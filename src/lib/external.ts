import data from '../data/external-posts.json';

/** scripts/fetch-feeds.ts 가 만드는 항목과 같은 형태 */
export interface ExternalPost {
  id: string;
  source: 'velog' | 'naver';
  title: string;
  url: string;
  publishedAt: string;
  thumbnail: string | null;
}

/** 외부 글(Velog·네이버) 최신순 */
export function getExternalPosts(): ExternalPost[] {
  return (data as ExternalPost[]).toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
