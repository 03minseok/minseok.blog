import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** 최신순 글 목록. 프로덕션 빌드에서는 draft 글을 뺀다. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !(import.meta.env.PROD && data.draft));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/**
 * 날짜를 "2026.12.09"로 표시한다.
 * - 내 글(YAML 날짜)은 UTC 자정으로 들어오므로 기본값 'UTC'로 읽는다.
 * - 외부 글(RSS 시각)은 한국 날짜로 보여야 하므로 'Asia/Seoul'을 넘긴다.
 */
export function formatDate(date: Date, timeZone = 'UTC'): string {
  return isoDate(date, timeZone).replaceAll('-', '.');
}

/** <time datetime>용 "2026-12-09" */
export function isoDate(date: Date, timeZone = 'UTC'): string {
  // sv-SE 로케일은 YYYY-MM-DD 형식을 준다
  return new Intl.DateTimeFormat('sv-SE', { timeZone }).format(date);
}
