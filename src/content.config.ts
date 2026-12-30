import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).optional(),
    draft: z.boolean().optional().default(false),
    /** Link preview picture under public/, 1200 x 630, with its description */
    preview: z.object({ image: z.string(), alt: z.string() }).optional(),
    sectionNav: z.boolean().optional().default(false),
  }),
});

export const collections = { blog };
