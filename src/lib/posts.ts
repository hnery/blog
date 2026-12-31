import { getCollection, type CollectionEntry } from 'astro:content';

// Visible posts: `hidden: true` frontmatter excludes a post from the
// production build entirely — home, archives, tag/month pages,
// prev/next chain, and its own /<slug>/ route (404 live). In DEV
// (astro dev, the Muse preview build) hidden posts stay visible so
// drafts can be previewed. Used by every route that lists posts.
export async function getVisiblePosts(): Promise<CollectionEntry<'posts'>[]> {
  const posts = await getCollection('posts');
  return import.meta.env.DEV ? posts : posts.filter((p) => !p.data.hidden);
}
