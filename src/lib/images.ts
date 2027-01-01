// Shared image resolution for the prototype.
//
// Images live under src/assets/posts/<slug>/<file>.jpg — ONE file
// per photo (copied from the Hexo source's <slug>/large/ by
// scripts/convert-hexo.mjs). The Hexo original also kept a hand-made
// 46px twin in small/; the prototype never reads small/ at all.
// The blur placeholder is generated at build time from the image
// (see getPlaceholder below), so a new post is just "drop one photo
// in src/assets/posts/<slug>/" — no small/ twin to make by hand,
// and no large/ subfolder either.
//
// import.meta.glob (eager) gives us the imported asset objects, so
// Astro knows each image's real width/height at build time — no
// layout shift, no hand-written aspect ratios.

import { getImage } from 'astro:assets';

export interface GalleryImage {
  file: string;
  post: string;
  large: ImageMetadata;
  width: number;
  height: number;
}

const imageGlob = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/posts/*/*.jpg',
  { eager: true },
);

function lookup(
  glob: Record<string, { default: ImageMetadata }>,
  post: string,
  file: string,
): ImageMetadata {
  const key = `../assets/posts/${post}/${file}`;
  const hit = glob[key];
  if (!hit) {
    throw new Error(
      `UnveilImage: missing image ${post}/${file} (looked up ${key})`,
    );
  }
  return hit.default;
}

/** Resolve one photo. Throws on a missing file. */
export function resolveImage(post: string, file: string): GalleryImage {
  const large = lookup(imageGlob, post, file);
  return { file, post, large, width: large.width, height: large.height };
}

/** Resolve an ordered gallery list (filenames) for a post. */
export function resolveGallery(post: string, files: string[]): GalleryImage[] {
  return files.map((file) => resolveImage(post, file));
}

export interface Placeholder {
  src: string;
  width: number;
  height: number;
}

/**
 * Generate the tiny blurred placeholder from the image only.
 * getImage resizes the source to 20px wide (aspect preserved)
 * as a low-quality WebP — the same blur-fast effect as the old
 * hand-made 46px small/ file, with no second file to maintain.
 * Returns null (and warns) instead of failing the build if the
 * placeholder cannot be generated; callers fall back to the plain
 * #f2f2f2 background, so one bad placeholder never breaks a page.
 */
export async function getPlaceholder(
  large: ImageMetadata,
): Promise<Placeholder | null> {
  try {
    const opt = await getImage({
      src: large,
      width: 20,
      format: 'webp',
      quality: 50,
    });
    return { src: opt.src, width: opt.width, height: opt.height };
  } catch (err) {
    console.warn(
      `UnveilImage: could not generate placeholder for ${large.src}:`,
      err,
    );
    return null;
  }
}

export interface OgImage { src: string; width: number; height: number; alt: string; }

/** 1200x630 cover crop for Open Graph / Twitter cards (JPG for scraper compat). */
export async function getOgImage(post: string, file: string, alt: string): Promise<OgImage | undefined> {
  try {
    const img = resolveImage(post, file);
    const opt = await getImage({ src: img.large, width: 1200, height: 630, fit: 'cover', format: 'jpg', quality: 80 });
    return {
      src: opt.src,
      // getImage won't upscale past the source width (covers are
      // 1152px), so report the real output size, not the request.
      width: Math.min(1200, img.width),
      height: Math.min(630, img.height),
      alt,
    };
  } catch (err) {
    console.warn(`getOgImage: could not generate ${post}/${file}:`, err);
    return undefined;
  }
}
