/**
 * Velog·네이버의 "전체" 글 목록을 한 번 가져와 src/data/external-posts.json 에 병합한다.
 *
 *   npm run backfill-feeds
 *
 * RSS(fetch-feeds.ts)는 최근 글 일부만 주기 때문에, RSS 범위 밖의 옛날 글을 채울 때만 손으로 실행한다.
 * 두 출처 모두 공개 문서가 없는 사이트 내부 API를 쓰므로 언제든 바뀔 수 있다 → 자동화에는 넣지 않는다.
 *
 * 병합 규칙
 * - 새 글은 추가한다.
 * - 이미 있는 글(RSS로 들어온 글)은 RSS 쪽 정보(정확한 시각 등)를 유지한다.
 *   단, Velog 공식 썸네일이 있으면 그것으로 바꾼다 (RSS 썸네일은 본문 첫 사진이라서).
 * - 한 출처가 실패하면 그 출처는 건너뛰고 경고만 출력한다. 일부만 받아진 경우에도 아무것도 반영하지 않는다.
 */
import {
  type ExternalPost,
  TIMEOUT_MS,
  USER_AGENT,
  errorMessage,
  loadPosts,
  makeId,
  normalizeUrl,
  savePosts,
} from './lib/external-store.ts';

const VELOG_USERNAME = '03minseok';
const NAVER_BLOG_ID = 'iris15977';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── Velog (GraphQL) ──────────────────────────────────────────────────

interface VelogPost {
  id: string;
  title: string;
  url_slug: string;
  released_at: string;
  thumbnail: string | null;
}

async function fetchVelogAll(): Promise<ExternalPost[]> {
  const query = `query ($username: String, $cursor: ID, $limit: Int) {
    posts(username: $username, cursor: $cursor, limit: $limit) { id title url_slug released_at thumbnail }
  }`;
  const LIMIT = 50;
  const all: VelogPost[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < 100; page++) {
    const res = await fetch('https://v2.velog.io/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
      body: JSON.stringify({ query, variables: { username: VELOG_USERNAME, cursor, limit: LIMIT } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { data?: { posts?: VelogPost[] }; errors?: { message: string }[] };
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '));
    const posts = json.data?.posts;
    if (!posts) throw new Error('응답에 posts가 없음');

    all.push(...posts);
    if (posts.length < LIMIT) break;
    cursor = posts.at(-1)!.id;
    await sleep(300);
  }

  return all.map((p) => {
    // RSS의 link와 같은 형태(슬러그를 퍼센트 인코딩)로 만들어야 id가 겹친다
    const url = normalizeUrl(`https://velog.io/@${VELOG_USERNAME}/${encodeURIComponent(p.url_slug)}`);
    return {
      id: makeId('velog', url),
      source: 'velog',
      title: p.title.trim(),
      url,
      publishedAt: new Date(p.released_at).toISOString(),
      thumbnail: p.thumbnail || null,
    };
  });
}

// ── 네이버 (블로그 글 목록 API) ─────────────────────────────────────────

interface NaverPost {
  logNo: string;
  title: string;
  addDate: string;
  isPostNotOpen?: string;
}

/**
 * 네이버 목록의 날짜 → ISO
 * - "2026. 6. 3."  → 한국 시간 그날 0시
 * - "21시간 전", "5분 전", "방금 전" → 지금 기준으로 계산 (최근 글만 이렇게 나오고, 대개 RSS에 이미 있다)
 */
function parseNaverDate(s: string, now: Date): string | null {
  const abs = s.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
  if (abs) {
    const [, y, m, d] = abs;
    return new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T00:00:00+09:00`).toISOString();
  }
  const rel = s.match(/(\d+)\s*(분|시간)\s*전/);
  if (rel) {
    const ms = Number(rel[1]) * (rel[2] === '분' ? 60_000 : 3_600_000);
    return new Date(now.getTime() - ms).toISOString();
  }
  if (s.includes('방금')) return now.toISOString();
  return null;
}

/** "%5B%EC%A0%95%EB%A6%AC%5D+React.js" → "[정리] React.js" */
function decodeNaverTitle(s: string): string {
  return decodeURIComponent(s.replace(/\+/g, ' '))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

async function fetchNaverAll(): Promise<ExternalPost[]> {
  const PER_PAGE = 30;
  const now = new Date();
  const all: NaverPost[] = [];
  let total = Infinity;

  for (let page = 1; (page - 1) * PER_PAGE < total && page <= 100; page++) {
    const url =
      `https://blog.naver.com/PostTitleListAsync.naver?blogId=${NAVER_BLOG_ID}` +
      `&viewdate=&currentPage=${page}&categoryNo=0&parentCategoryNo=0&countPerPage=${PER_PAGE}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // 응답 안의 HTML 조각에 JSON에서 허용되지 않는 \' 이스케이프가 섞여 있다
    const text = (await res.text()).replace(/\\'/g, "'");
    const json = JSON.parse(text) as { resultCode: string; totalCount: string; postList?: NaverPost[] };
    if (json.resultCode !== 'S' || !json.postList) throw new Error(`resultCode=${json.resultCode}`);

    total = Number(json.totalCount);
    all.push(...json.postList);
    if (json.postList.length === 0) break;
    await sleep(500);
  }

  if (Number.isFinite(total) && all.length < total) {
    throw new Error(`목록이 덜 받아짐 (${all.length}/${total})`);
  }

  const posts: ExternalPost[] = [];
  for (const p of all) {
    if (p.isPostNotOpen === '1') continue;
    const publishedAt = parseNaverDate(p.addDate, now);
    if (!publishedAt) {
      console.warn(`  · 날짜를 읽지 못해 건너뜀: ${p.logNo} "${p.addDate}"`);
      continue;
    }
    const url = normalizeUrl(`https://blog.naver.com/${NAVER_BLOG_ID}/${p.logNo}`);
    posts.push({
      id: makeId('naver', url),
      source: 'naver',
      title: decodeNaverTitle(p.title),
      url,
      publishedAt,
      thumbnail: null,
    });
  }
  return posts;
}

// ── 병합 ─────────────────────────────────────────────────────────────

async function main() {
  const existing = await loadPosts();
  const merged = new Map(existing.map((p) => [p.id, p]));

  const sources = [
    { name: 'velog', fetchAll: fetchVelogAll },
    { name: 'naver', fetchAll: fetchNaverAll },
  ] as const;

  for (const { name, fetchAll } of sources) {
    let posts: ExternalPost[];
    try {
      posts = await fetchAll();
    } catch (err) {
      console.warn(`⚠ [${name}] 전체 목록 수집 실패, 기존 데이터 유지: ${errorMessage(err)}`);
      continue;
    }
    let added = 0;
    let thumbUpdated = 0;
    for (const post of posts) {
      const prev = merged.get(post.id);
      if (!prev) {
        merged.set(post.id, post);
        added++;
      } else if (post.thumbnail && post.thumbnail !== prev.thumbnail) {
        merged.set(post.id, { ...prev, thumbnail: post.thumbnail });
        thumbUpdated++;
      }
    }
    console.log(`✓ [${name}] 전체 ${posts.length}개 읽음, 새 글 ${added}개, 썸네일 갱신 ${thumbUpdated}개`);
  }

  await savePosts(merged.values(), existing);
}

main().catch((err) => {
  console.error('✗ 실패:', err);
  process.exit(1);
});
