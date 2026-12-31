// scripts/convert-hexo.mjs
//
// Converts Hexo year-in-review posts to Astro MDX — WITHOUT hand-rewriting
// the posts. Prose is preserved verbatim; only the Hexo tags are replaced.
//
//   node scripts/convert-hexo.mjs            (uses the default source dir)
//   SOURCE_DIR=/path/to/hexo/source/_posts node scripts/convert-hexo.mjs
//
// Input : <SOURCE_DIR>/{2016,2017,about,academy-of-sciences,gear,london,
//          newyork-sights,peterluger,resume}.md  (+ <slug>/large/*.jpg)
// Output: src/content/posts/<slug>.mdx
//         src/assets/posts/<slug>/*.jpg  (copied verbatim, flat —
//         no large/ subfolder; the Hexo source's large/ is flattened)
//         — the original's small/ twins are NOT copied:
//         the blur placeholder is generated at build time from the
//         image (getPlaceholder in src/lib/images.ts), so a
//         small/ file is never needed.
//
// Hexo tag -> Astro component mapping (see themes/custom/scripts/custom_plugins.js):
//   {% img_unveil FILE %}            -> <UnveilImage post="SLUG" file="FILE" />
//   {% photo_grid %} ... {% endphoto_grid %}
//       rows split by newline, cells by '|', cell = "FILE COLSPAN ROWSPAN"
//       (colspan/rowspan optional, default 1)
//                                    -> <PhotoGrid post="SLUG" rows={[...]} />
//   {% post_link SLUG TEXT %}        -> [TEXT](/SLUG/)
//   {% video_unveil SRC IMG %}       -> <VideoUnveil src="SRC" poster="IMG" />
//   {% pullquote CLASSES %} ... {% endpullquote %}
//                                    -> <Pullquote className="CLASSES">…</Pullquote>
//                                    (src/components/Pullquote.astro, supplied
//                                    by PostPage like the other components)
//   :emoji: shortcodes (hexo-filter-github-emojis in the original) are
//   replaced with the emoji itself for the codes actually used in the
//   posts (:camera:, :mag:, :iphone:, :disappointed:, :uk: —
//   :uk: becomes the 🇬🇧 Unicode flag character. Note the tradeoff:
//   on Windows/desktop browsers, which do not support regional-
//   indicator flag emoji, it renders as the plain letters "GB".
//
// The generated .mdx files are build artifacts: re-run this script after
// editing an original, or write new posts directly in MDX using the
// components above (see README.md). The originals are never modified.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir =
  process.env.SOURCE_DIR ??
  '/home/hatch/workspace/hnery-blog-source/source/_posts';
const outDir = join(root, 'src/content/posts');
const assetsDir = join(root, 'src/assets/posts');
const POSTS = [
  '2016',
  '2017',
  'about',
  'academy-of-sciences',
  'gear',
  'london',
  'newyork-sights',
  'peterluger',
  'resume',
];

// GitHub-emoji shortcodes actually used in the posts (the original ran
// hexo-filter-github-emojis, so :camera: rendered as an emoji, not text).
// Unknown codes are left untouched rather than guessed.
// :uk: maps to the 🇬🇧 Unicode flag — on Windows/desktop browsers it
// renders as the plain letters "GB" (no regional-indicator flag support).
const EMOJI = {
  camera: '📷',
  mag: '🔍',
  iphone: '📱',
  disappointed: '😞',
  uk: '🇬🇧',
};

function replaceEmoji(text) {
  return text.replace(/:([a-z_]+):/g, (m, name) =>
    EMOJI[name] !== undefined ? EMOJI[name] : m,
  );
}

// NOTE: the generated MDX deliberately does NOT import the components.
// They are supplied by src/layouts/PostPage.astro via
// <Content components={{ UnveilImage, PhotoGrid, VideoUnveil }} />.
// That is what lets the layout swap PhotoGrid's rendering (grid /
// per-block carousel / per-block masonry) without touching the .mdx —
// a locally-imported MDX component would win over the components prop
// and could not be swapped.
const COMPONENT_IMPORTS = '';

// --- minimal frontmatter parsing (the originals only use scalars + lists) ---
function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error('no frontmatter found');
  const fields = {};
  let currentList = null;
  for (const line of m[1].split('\n')) {
    // List items may be indented (london.md writes its photos list as
    // "  - bigben_photo.jpg").
    const listItem = line.match(/^\s*-\s+(.+)$/);
    if (listItem && currentList) {
      fields[currentList].push(listItem[1].trim());
      continue;
    }
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) {
      currentList = null;
      if (kv[2] === '') {
        fields[kv[1]] = [];
        currentList = kv[1];
      } else {
        fields[kv[1]] = kv[2].trim();
      }
    }
  }
  return { fields, body: text.slice(m[0].length) };
}

function yamlString(v) {
  return JSON.stringify(String(v));
}

function convertBody(slug, body, audit) {
  // Single in-order pass over the Hexo tags, so `gallery` follows the
  // document order, not tag type.
  const gallery = [];
  const seen = new Set();
  const note = (file) => {
    audit.referenced.add(file);
    if (!seen.has(file)) {
      seen.add(file);
      gallery.push(file);
    }
  };

  const tagRe =
    /\{%\s*(photo_grid|pullquote|img_unveil|post_link|video_unveil)\b([\s\S]*?)%\}/g;
  let out = '';
  let lastIndex = 0;
  let m;
  while ((m = tagRe.exec(body)) !== null) {
    out += body.slice(lastIndex, m.index);
    const [, tag, argsRaw] = m;
    const args = argsRaw.trim();
    if (tag === 'photo_grid') {
      const endRe = /\{%\s*endphoto_grid\s*%\}/g;
      endRe.lastIndex = tagRe.lastIndex;
      const end = endRe.exec(body);
      if (!end) throw new Error(`photo_grid without endphoto_grid in ${slug}`);
      const content = body.slice(tagRe.lastIndex, end.index);
      const rows = content
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((row) =>
          row.split('|').map((cell) => {
            const parts = cell.trim().split(/\s+/);
            const [file, colspan, rowspan] = parts;
            note(file);
            const obj = { file };
            if (colspan !== undefined) obj.colspan = Number(colspan);
            if (rowspan !== undefined) obj.rowspan = Number(rowspan);
            return obj;
          }),
        );
      out += `<PhotoGrid post="${slug}" rows={${JSON.stringify(rows)}} />`;
      lastIndex = end.index + end[0].length;
      tagRe.lastIndex = lastIndex;
    } else if (tag === 'pullquote') {
      const endRe = /\{%\s*endpullquote\s*%\}/g;
      endRe.lastIndex = tagRe.lastIndex;
      const end = endRe.exec(body);
      if (!end) throw new Error(`pullquote without endpullquote in ${slug}`);
      const content = body.slice(tagRe.lastIndex, end.index).trim();
      // Classes are the Hexo pullquote classes, e.g. "monospace small
      // pull-right" (peterluger.md). The inner content is left as
      // markdown — it renders through the Pullquote component's slot.
      out += `<Pullquote className="${args.replace(/"/g, '')}">\n${content}\n</Pullquote>`;
      lastIndex = end.index + end[0].length;
      tagRe.lastIndex = lastIndex;
    } else if (tag === 'img_unveil') {
      const file = args.split(/\s+/)[0];
      note(file);
      out += `<UnveilImage post="${slug}" file="${file}" />`;
      lastIndex = tagRe.lastIndex;
    } else if (tag === 'post_link') {
      const parts = args.split(/\s+/);
      const target = parts[0];
      const text = parts.slice(1).join(' ');
      out += `[${text}](/${target}/)`;
      lastIndex = tagRe.lastIndex;
    } else if (tag === 'video_unveil') {
      const parts = args.split(/\s+/);
      out += `<VideoUnveil src="${parts[0]}" poster="${parts[1]}" />`;
      lastIndex = tagRe.lastIndex;
    }
  }
  out += body.slice(lastIndex);
  // GitHub-emoji shortcodes, as the original Hexo filter rendered them.
  return { body: replaceEmoji(out), gallery };
}

let hadMissing = false;

for (const slug of POSTS) {
  const srcFile = join(sourceDir, `${slug}.md`);
  const raw = readFileSync(srcFile, 'utf8');
  const { fields, body } = parseFrontmatter(raw);
  const audit = { referenced: new Set() };
  const { body: converted, gallery } = convertBody(slug, body, audit);

  // Copy images verbatim (flat — see header), including any
  // on-disk files the post does not reference, so nothing is lost.
  // Some posts (gear) have no image folder at all — that is fine,
  // not an error. The original's small/ twins are deliberately not
  // copied: the placeholder is generated from the image at build time.
  const unused = [];
  {
    const srcImages = join(sourceDir, slug, 'large');
    const destImages = join(assetsDir, slug);
    if (existsSync(srcImages)) {
      mkdirSync(destImages, { recursive: true });
      for (const f of readdirSync(srcImages)) {
        cpSync(join(srcImages, f), join(destImages, f));
      }
    }
  }
  const readIfExists = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
  const onDisk = new Set([...readIfExists(join(sourceDir, slug, 'large'))]);
  const missing = [...audit.referenced].filter((f) => !onDisk.has(f));
  const unusedFiles = [...onDisk].filter((f) => !audit.referenced.has(f));
  if (missing.length) hadMissing = true;

  const frontmatter = [
    '---',
    `title: ${yamlString(fields.title)}`,
    `date: ${yamlString(fields.date)}`,
    `tags: ${JSON.stringify(fields.tags ?? [])}`,
    `excerpt: ${yamlString(fields.excerpt ?? '')}`,
    `photos: ${JSON.stringify(fields.photos ?? [])}`,
    `gallery: ${JSON.stringify(gallery)}`,
    'mediaLayout: grid',
    '---',
    '',
  ].join('\n');

  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${slug}.mdx`),
    `${frontmatter}${COMPONENT_IMPORTS}\n\n${converted}`,
  );

  console.log(`\n${slug}: ${audit.referenced.size} images referenced, gallery ${gallery.length}`);
  console.log(`  missing: ${missing.length ? missing.join(', ') : 'none'}`);
  console.log(`  on disk but unreferenced: ${unusedFiles.length ? unusedFiles.join(', ') : 'none'}`);
  void unused;
}

if (hadMissing) {
  console.error('\nWARNING: some referenced images are missing — see above.');
  process.exitCode = 1;
} else {
  console.log('\nConvert OK: no missing images.');
}
