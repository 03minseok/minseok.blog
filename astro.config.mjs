import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
// https://astro.build/config
export default defineConfig({
  // 예전 작성글 목록 주소 → 홈 (목록이 홈으로 옮겨짐)
  redirects: {
    '/posts': '/',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});