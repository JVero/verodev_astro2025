import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { markdownVersions } from '../../lib/markdown-versions';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.filter((post) => post.id in markdownVersions).map((post) => ({ params: { slug: post.id } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(markdownVersions[params.slug!], { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
