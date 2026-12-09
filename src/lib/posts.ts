import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** 최신순 글 목록. 프로덕션 빌드에서는 draft 글을 뺀다. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !(import.meta.env.PROD && data.draft));
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** <time datetime>용 "2026-12-09" (YAML 날짜는 UTC 자정으로 들어오므로 UTC 기준으로 읽는다) */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 화면 표시용 "2026.12.09" */
export function formatDate(date: Date): string {
  return isoDate(date).replaceAll('-', '.');
}
