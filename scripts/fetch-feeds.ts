/**
 * Velog·네이버 RSS를 읽어 src/data/external-posts.json 에 병합한다.
 *
 *   npm run fetch-feeds   (= node scripts/fetch-feeds.ts, Node 22.18+ 의 TS 실행 기능 사용)
 *
 * 규칙
 * - RSS에는 최근 글 일부만 있으므로 기존 JSON과 id 기준으로 병합한다. 절대 덮어쓰지 않는다.
 * - 이미 있는 글은 제목·썸네일·날짜만 최신 값으로 갱신하고, RSS에서 사라진 글은 그대로 둔다.
 * - 한 출처의 요청이 실패하면 그 출처는 건너뛰고 경고만 출력한다 (기존 데이터 유지, 종료 코드 0).
 * - 내용이 바뀌었을 때만 파일을 쓴다 (GitHub Actions에서 빈 커밋 방지).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type Source = 'velog' | 'naver';

export interface ExternalPost {
  id: string; // `${source}:${url}`
  source: Source;
  title: string;
  url: string;
  publishedAt: string; // ISO 8601
  thumbnail: string | null;
}

const FEEDS: { source: Source; url: string }[] = [
  { source: 'velog', url: 'https://v2.velog.io/rss/@03minseok' },
  { source: 'naver', url: 'https://rss.blog.naver.com/iris15977.xml' },
];

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = resolve(ROOT, 'src/data/external-posts.json');
const TIMEOUT_MS = 15_000;

// ── RSS 파싱 (두 피드 모두 단순한 RSS 2.0이라 정규식으로 충분) ──────────────

function getTag(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  if (!m) return null;
  return unwrapCdata(m[1]).trim();
}

function unwrapCdata(s: string): string {
  const m = s.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return m ? m[1] : decodeEntities(s);
}

function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');
}

/** 추적용 쿼리(?fromRss=true 등)와 해시를 뗀 정규 URL */
function normalizeUrl(raw: string): string {
  const u = new URL(raw.trim());
  u.search = '';
  u.hash = '';
  return u.toString();
}

/** description HTML 안의 첫 번째 <img src> */
function firstImage(html: string | null): string | null {
  if (!html) return null;
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (!m) return null;
  const src = decodeEntities(m[1]);
  return /^https?:\/\//.test(src) ? src.replace(/^http:\/\//, 'https://') : null;
}

function parseFeed(xml: string, source: Source): ExternalPost[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const posts: ExternalPost[] = [];
  for (const item of items) {
    const title = getTag(item, 'title');
    const guid = getTag(item, 'guid');
    const link = getTag(item, 'link') ?? guid;
    const pubDate = getTag(item, 'pubDate');
    if (!title || !link || !pubDate) continue;

    const date = new Date(pubDate);
    if (Number.isNaN(date.getTime())) continue;

    // guid가 URL이면 우선 사용 (네이버는 guid가 쿼리 없는 깔끔한 주소)
    const url = normalizeUrl(guid && /^https?:\/\//.test(guid) ? guid : link);
    posts.push({
      id: `${source}:${url}`,
      source,
      title,
      url,
      publishedAt: date.toISOString(),
      thumbnail: firstImage(getTag(item, 'description')),
    });
  }
  return posts;
}

// ── 수집 ─────────────────────────────────────────────────────────────

async function fetchFeed(source: Source, url: string): Promise<ExternalPost[] | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; blog-feed-fetcher)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts = parseFeed(await res.text(), source);
    if (posts.length === 0) throw new Error('글을 하나도 읽지 못함 (피드 형식이 바뀌었을 수 있음)');
    return posts;
  } catch (err) {
    console.warn(`⚠ [${source}] 수집 실패, 기존 데이터 유지: ${err instanceof Error ? err.message : err}`);
    return null;
  }
}

async function loadExisting(): Promise<ExternalPost[]> {
  let text: string;
  try {
    text = await readFile(OUTPUT, 'utf8');
  } catch {
    return []; // 첫 실행
  }
  const data: unknown = JSON.parse(text); // 깨진 JSON이면 여기서 예외 → 파일을 건드리지 않고 종료
  if (!Array.isArray(data)) throw new Error(`${OUTPUT} 형식이 배열이 아님`);
  return data as ExternalPost[];
}

async function main() {
  const existing = await loadExisting();
  const merged = new Map(existing.map((p) => [p.id, p]));
  const before = JSON.stringify(existing);

  for (const { source, url } of FEEDS) {
    const posts = await fetchFeed(source, url);
    if (!posts) continue;
    let added = 0;
    for (const post of posts) {
      if (!merged.has(post.id)) added++;
      merged.set(post.id, { ...merged.get(post.id), ...post });
    }
    console.log(`✓ [${source}] RSS ${posts.length}개 읽음, 새 글 ${added}개`);
  }

  const result = [...merged.values()].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
  );

  if (JSON.stringify(result) === before) {
    console.log(`변경 없음 (총 ${result.length}개)`);
    return;
  }
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`저장: src/data/external-posts.json (총 ${result.length}개)`);
}

main().catch((err) => {
  console.error('✗ 실패:', err);
  process.exit(1);
});
