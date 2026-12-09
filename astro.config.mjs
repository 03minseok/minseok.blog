import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
// https://astro.build/config
export default defineConfig({
  // 배포 주소. 링크 미리보기(OG)·canonical의 전체 주소를 만들 때 쓴다
  site: 'https://minseok-blog.vercel.app',
  // 예전 작성글 목록 주소 → 홈 (목록이 홈으로 옮겨짐)
  redirects: {
    '/posts': '/',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});