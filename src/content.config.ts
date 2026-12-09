import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 글 하나 = 폴더 하나: src/content/posts/<slug>/index.md (+ 사진)
// 폴더 이름이 그대로 URL slug가 된다 → /posts/<slug>
const posts = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      image: image(),
      imageAlt: z.string().optional(),
      caption: z.string().optional(),
      place: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
