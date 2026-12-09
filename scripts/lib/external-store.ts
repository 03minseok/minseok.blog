/**
 * src/data/external-posts.json 읽기·병합·저장 (fetch-feeds, backfill-feeds 공용)
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Source = 'velog' | 'naver';

export interface ExternalPost {
  id: string; // `${source}:${url}`
  source: Source;
  title: string;
  url: string;
  publishedAt: string; // ISO 8601
  thumbnail: string | null;
}

export const USER_AGENT = 'Mozilla/5.0 (compatible; blog-feed-fetcher)';
export const TIMEOUT_MS = 15_000;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUTPUT = resolve(ROOT, 'src/data/external-posts.json');

export function makeId(source: Source, url: string): string {
  return `${source}:${url}`;
}

/** 추적용 쿼리(?fromRss=true 등)와 해시를 뗀 정규 URL */
export function normalizeUrl(raw: string): string {
  const u = new URL(raw.trim());
  u.search = '';
  u.hash = '';
  return u.toString();
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** 기존 JSON. 파일이 없으면 빈 배열, 깨져 있으면 예외 (→ 파일을 건드리지 않고 종료) */
export async function loadPosts(): Promise<ExternalPost[]> {
  let text: string;
  try {
    text = await readFile(OUTPUT, 'utf8');
  } catch {
    return [];
  }
  const data: unknown = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error(`${OUTPUT} 형식이 배열이 아님`);
  return data as ExternalPost[];
}

/** 최신순 정렬 후, 내용이 바뀌었을 때만 저장한다. 저장했으면 true */
export async function savePosts(posts: Iterable<ExternalPost>, before: ExternalPost[]): Promise<boolean> {
  const result = [...posts].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
  );
  if (JSON.stringify(result) === JSON.stringify(before)) {
    console.log(`변경 없음 (총 ${result.length}개)`);
    return false;
  }
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(`저장: src/data/external-posts.json (총 ${result.length}개)`);
  return true;
}
