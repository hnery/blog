# hnery — Astro prototype

A working Astro 5 prototype of the whole Hexo 3.8 site in `hnery/blog`
(last commit 2018-12-30), prepared for production on GitHub Pages.
GitHub is connected and access to `hnery/blog` is verified; the
migration is to go up as a pull request. The PR has not been merged
yet and the Pages source has not been switched yet, so the live site
still serves the old Hexo build from the `gh-pages` branch.

Source of truth (read-only, untouched):
`~/workspace/hnery-blog-source/` — the cloned Hexo repo.

> Update 2026-12-31: the "My Gear" post is hidden at Henry's
> request via `hidden: true` frontmatter — excluded from the
> production build (home, archives, tags, months, prev/next, and
> `/gear/` itself 404s), still visible in DEV for previewing
> drafts. Filtering: `getVisiblePosts()` in `src/lib/posts.ts`,
> used by every route. 8 visible posts, 23 production pages.
> Historical counts below describe the original 9-post conversion.

## What it is

- **All 9 posts**, markdown reused wholesale (see "How the conversion
  works" below), at the original permalinks (`permalink: :title/` in
  Hexo's `_config.yml`): `/2016/`, `/2017/`, `/about/`,
  `/academy-of-sciences/`, `/gear/`, `/london/`, `/newyork-sights/`,
  `/peterluger/`, `/resume/`.
- 97 photos in total (40 in 2016, 24 in 2017, 1 in about, 11 in
  Academy of Sciences, 9 in London, 10 in New York Sights, 1 in Peter
  Luger, 1 in resume; gear has no photos) with the original blur-fast
  loading, rebuilt without jQuery / unveil.js.
- Three media layouts, switchable per post — grid (default, faithful to
  the original), carousel, masonry — all rendering **inline**, at each
  image block's original spot in the prose. Production uses the
  original grid setup unless a post's frontmatter says otherwise (see
  "Switching layouts"). Comparing layouts on the same content
  (`/2017/`, `/2017/carousel/`, `/2017/masonry/`) is dev-only.
- Cover: on the home cards only, the title is **centred** on the
  cover photo (frontmatter `photos[0]`), exactly as the original
  front-page post preview card — title, then a line break, then the
  small excerpt underneath it (`<small class='_excerpt'>`, colour
  #DDD, as in the original `posts_list.ejs`). No "Open post" link,
  no photo count, no date — no meta line at all on the cover
  besides title + excerpt. The excerpt is also shown on the post
  page itself, under the title, as in the original `post.ejs`.
  Post pages have NO hero cover — the original `post.ejs` is just
  title, excerpt, then content.
- Global nav on every page, copied from the original
  (`nav.ejs` / `nav.css`): `hnery` brand left, `Archives` and
  `About` right; sticky on top on small screens, a left-aligned
  column on screens ≥1100px; a `tags(+)` / `tags(-)` toggle on
  post pages. Plus an `/archives/` page listing all 9 posts by
  month and by tag.

## Run it

```bash
cd ~/workspace/hnery-astro-prototype
npm install          # once (Astro 5, Node 24, npm 10.9.4)
npm run dev          # local preview, usually http://localhost:4321
npm run build        # static build into dist/
npm run preview      # serve the built dist/ locally
```

Build result (verified 2026-11-26, after converting all 9 posts):
**passes, 28 pages** — `/` plus each of the 9 posts in grid, carousel
and masonry (`/<slug>/`, `/<slug>/carousel/`, `/<slug>/masonry/`).
Preview served all checked routes with HTTP 200
(`/`, all 9 post pages, `/london/carousel/`,
`/newyork-sights/masonry/`, `/gear/carousel/`). The global nav and
`/archives/` page added 2026-11-29 bring it to **29 pages**, build
still passing, with `/`, `/london/`, `/archives/` and
`/2016/carousel/` all serving HTTP 200. The dedicated tag pages
added 2026-11-29 (one per tag, 9 tags) bring it to **38 pages**.
Since 2026-12-17 the layout switcher and the `/carousel/` +
`/masonry/` comparison routes are dev-only, so a production build is
**20 pages**: home + archives + 9 posts + 9 tag pages.
Since 2026-12-31 (live-vs-preview alignment, below) production is
**24 pages**: + 4 month archive pages (`/archives/2017/01/`, `/02/`,
`/08/`, `/12/`).

## How the conversion works

`scripts/convert-hexo.mjs` reads the original `.md` files and generates
`src/content/posts/<slug>.mdx` for all 9 posts. It does **not**
hand-rewrite the posts: prose is preserved verbatim (verified by
diffing the originals against the generated files with only the tags
normalised), frontmatter (title, date, tags, excerpt, photos) is
preserved, and the images are copied verbatim to
`src/assets/posts/<slug>/` — flat, no subfolders; the original's
`small/` twins are not copied, since the placeholder is generated
from the image at build time (see "How blur-fast loading works now").

Re-run it after editing an original:

```bash
node scripts/convert-hexo.mjs   # or: npm run convert
```

It prints an audit per post (images referenced / missing / unreferenced)
and exits non-zero if anything referenced is missing. New posts should
be written directly in MDX using the components below — the converter
is only for the Hexo originals.

### Hexo tag → Astro component mapping

| Hexo (`themes/custom/scripts/custom_plugins.js`) | Astro |
|---|---|
| `{% img_unveil FILE %}` — container with `data-large="large/FILE"`, `data-small="small/FILE"` (original only; the Astro build generates its placeholder from the image) | `<UnveilImage post="2017" file="FILE" />` — `src/components/UnveilImage.astro` |
| `{% photo_grid %} … {% endphoto_grid %}` — rows by newline, cells by `\|`, cell = `FILE COLSPAN ROWSPAN` (defaults 1), rendered as a `<table>` | `<PhotoGrid post="2017" rows={[[{"file":"…","colspan":2}], …]} />` — `src/components/PhotoGrid.astro` |
| `{% post_link SLUG TEXT %}` | `[TEXT](/SLUG/)` — e.g. `[post](/london/)`, `[visit](/newyork-sights/)`, `[here](/peterluger/)` |
| `{% video_unveil SRC IMG %}` — not used in any post | `<VideoUnveil src="SRC" poster="IMG" />` — `src/components/VideoUnveil.astro` |
| `{% pullquote CLASSES %} … {% endpullquote %}` — only in `peterluger.md` | `<Pullquote className="CLASSES">…</Pullquote>` — `src/components/Pullquote.astro`, supplied by PostPage like the other components; inner content stays markdown and renders through the slot |
| `:emoji:` shortcodes (the original ran `hexo-filter-github-emojis`) | replaced with the emoji itself for the codes actually used: `:camera:` 📷, `:mag:` 🔍, `:iphone:` 📱, `:disappointed:` 😞, `:uk:` 🇬🇧. Note: the 🇬🇧 Unicode flag renders as the plain letters "GB" on Windows/desktop browsers, which do not support regional-indicator flag emoji — the custom Twemoji flag component (`UkFlag`) was removed 2026-12-06 at the user's request, so that is the accepted cost. All five codes are audited in the converter (`scripts/convert-hexo.mjs`); no literal shortcode remains in any built page. |

### Per-post notes

- **about** ("Hello") — 1 photo (`me.jpg`, also the cover). Its
  internal links `[gear](/gear)` and `[here](/resume)` are plain
  markdown links in the original and now resolve.
- **academy-of-sciences** — a photo essay like the year-in-review
  posts: 11 single `img_unveil` photos, one per section (butterflies,
  spider, turtle, lizard, gecko, stingray, roof, building). Cover is
  frontmatter `photos[0]` (`butterfly.jpg`).
- **gear** ("My Gear") — not a photo post at all: a text list of
  camera / phone gear, no photos, no image folder in the original.
  Converted as-is; it gets a plain title card and a plain title
  on the post page (no cover to overlay, and no hero anywhere). Its `:camera:` / `:mag:` / `:iphone:` /
  `:disappointed:` shortcodes are now real emoji.
- **london** — photo essay: 2 `photo_grid`s + 1 single photo
  (9 images). Its frontmatter `photos` list is indented in the
  original (`  - bigben_photo.jpg`) — the converter's frontmatter
  parser accepts indented list items, so the cover is
  `bigben_photo.jpg` (unreferenced in the body, copied anyway).
- **newyork-sights** — photo/food essay: 2 `photo_grid`s + 4 single
  photos (10 images). Cover is frontmatter `photos[0]`
  (`subway_w4.jpg`, also unreferenced in the body, copied anyway).
  Its `[again](/peterluger)` link now resolves.
- **peterluger** — 1 photo (`steak.jpg`, also the cover) plus the
  site's only `{% pullquote %}` (restaurant name / address, floated
  right in monospace, as in Hexo). Its bare `https://peterluger.com/`
  line inside the pullquote renders as plain text, as in the original
  — it is not turned into a link.
- **resume** ("Henry Lung") — modernised 2026-12-31 (staging layout
  D "Chips"): centred header/intro (`hello@lunghenry.com` excerpt),
  Meta parent heading with Instagram Labs / Groups indented behind a
  left rule, projects as grey mono chips via `<ProjectChips items=
  {[{label, href?}]} />` (`src/components/ProjectChips.astro`,
  supplied by PostPage like UnveilImage; linked chips ↗ + border,
  new tab), Earlier year-column, education, no skills; 1 photo
  (`sf.jpg`, also the cover) at the bottom. Resume CSS is scoped to
  the `.resume` wrapper in BaseLayout. The date still appears at the
  bottom of the post body, as in the original theme.

One deliberate difference from the original grid: the old table's
`rowspan` was supported in the plugin but **never used** in 2016/2017
(every cell is `FILE` or `FILE COLSPAN`). The converter preserves
rowspan if it appears, and `PhotoGrid` renders it (`grid-row: span N`).

## How blur-fast loading works now

Original: jQuery `unveil` on scroll → load the tiny `small/` image
(46px wide — verified with PIL), stretch + blur it 15px as a placeholder,
set the aspect-ratio padding from its natural size, then load `large/`
(1152px) and fade it in, removing the small one.

Now (`src/components/UnveilImage.astro`, `src/lib/images.ts`) — the
`small/` folder is gone from the build (2026-11-29: the user chose
"generated placeholder from the large image only"; 2026-12-06 the
folders were flattened — photos now sit directly in
`src/assets/posts/<slug>/`, no `large/` or `small/` subfolder):

1. Images are resolved with `import.meta.glob` from
   `src/assets/posts/<slug>/` only, so Astro knows each
   image's real width/height at build time.
2. The container gets `aspect-ratio: <width> / <height>` from that
   metadata — **no layout shift**, no waiting for an image to load to
   learn its ratio.
3. The placeholder is GENERATED at build time from the image
   (`getPlaceholder` in `src/lib/images.ts`): `getImage` resizes
   the source to **20px wide as a low-quality (50) WebP**
   — ~150–200 bytes per photo. It is rendered immediately, stretched
   to fill and blurred 15px (`filter: blur(15px)`, scaled 1.1 to hide
   the blurred edges) — the same fast placeholder, visible on first
   paint, with no hand-made twin file. If it cannot be generated
   for a photo, the figure falls back to its plain `#f2f2f2`
   background instead of failing the build (a warning is logged).
   The old `small/` files were deleted 2026-12-06 (they were unused
   copies; the originals still exist in the read-only Hexo source).
4. The image is native lazy-loaded (`loading="lazy"`,
   `decoding="async"`) and Astro's `<Image>` generates responsive
   widths (640 / 768 / 1152, WebP) with `srcset`. A tiny inline `onload`
   handler fades it in over 1s and hides the blur layer — the original
   behaviour, for every image including home covers. There is no
   permanent blurred-backdrop fill anywhere (an earlier round added
   one, `fillBackdrop`, to fake a fill on covers/heroes; it was
   removed 2026-11-28 when the covers were restored to the
   original's width-first fill — see "Home covers follow the
   original" below). No JS bundle.
5. `<noscript>` shows the large image directly, as in the original.

The carousel (`src/components/Carousel.tsx`) uses the same trick:
generated 20px blur placeholder under the large one, cross-fade on load.

Carousel height is dictated by the FIRST image in the block:
the frame's aspect ratio is the first photo's aspect ratio
(`PhotoGridCarousel.astro`), so at full column width its height
is column width / first-image aspect — a 4:3 first photo is 576px
tall, a square first photo 768px tall. Only a very tall first
image is reined in, by a generous cap of `min(1200px, 90vh)` in
`BaseLayout.astro`: the frame is narrowed to cap × aspect so its
height is the cap, still at the first image's aspect ratio. The
frame WIDTH is dynamic per slide: fixed height × the current
slide's aspect ratio, animating over the same 0.6s as the
cross-fade, capped at the viewport (100vw − 20px) rather than the
768px text column — a wider slide after a square first frame
(e.g. Zaanse Schans in 2017: square, square, then 4:3) widens the
frame to fill it exactly instead of letterboxing. No cropping, no
height change between slides. Slides are aspect-fill
(`object-fit: cover`, inset: 0) and ONLY the container sizing
animates — the photo fills the frame as it resizes, with no
letterbox bars mid-transition and no per-slide reveal/clip (an
earlier reveal/clip version made the outgoing photo appear to
zoom in to match the destination photo). In the settled state the
frame matches the active slide's aspect, so cover and contain
are pixel-identical there. On a narrow phone the viewport cap
binds, so a wider slide stays column-width there. Separately, a
portrait `UnveilImage` — single or grid cell — is still capped at
600px (`.unveil--portrait` in `UnveilImage.astro`) and letterboxes
instead of cropping; portraits still show in full, just inside
the cap.

## No photo is ever cropped — except home covers, which follow the original

Every photo shows in full at its natural aspect ratio, everywhere —
grid, carousel, masonry, single photos — letterboxed inside its
frame if needed, never cover-cropped. Audited places:

- `UnveilImage` (single photos, grid cells, masonry items):
  both the large image and the blurred placeholder use
  `object-fit: contain`, centred. The figure's aspect ratio already
  matches the photo, so this normally fills it exactly; where the
  portrait 600px cap makes the figure a different shape, the photo
  letterboxes instead of cropping. Grid cells are no longer
  stretched to the row height: each cell sizes to its own photo
  aspect, top-aligned, so a mixed portrait+landscape row (Blue
  Mountain, 2016: 4:3 + 3:4) shows both photos in full side by
  side with no grey bars.
- Carousel slides: aspect-fill — each slide fills the stage
  (inset: 0, `object-fit: cover`, centred) and only the stage
  (container) width animates, to fixed height × the active
  slide's aspect ratio. In the settled state the frame matches
  the slide's aspect, so the sharp image fills it exactly with
  no crop and no letterbox; mid-transition it fills the frame
  as the container resizes, with no letterbox bars. (On a
  narrow phone the viewport cap can still force a wider slide
  to letterbox in the settled state.)
- Video: `VideoUnveil` sets only `width: 100%` — no object-fit, no
  cropping.

**The one exception is the home cover card, and it is deliberate:**
it copies the ORIGINAL Hexo front-page card
(`themes/custom/layout/_partial/posts_list.ejs`,
`themes/custom/source/css/posts_list.css`, `img_loading.css`),
where the photo FILLS the 3:2 frame width-first — `width: 100%;
height: auto; position: absolute; top: 50%; transform:
translate(0%,-50%)` — vertically centred, with excess top/bottom
cropped by `overflow: hidden`. No letterbox bars, no blurred
extension filling gaps — the photo itself fills the space.
See "Home covers follow the original" below.

Verified in the built `dist/`: carousel sharp photos use
`object-fit: cover` (aspect-fill), but in the settled state the
frame matches the slide's aspect, so cover and contain are
pixel-identical there — no crop. Every other sharp photo layer
in a post is `object-fit: contain`. The home cover sharp image
is the deliberate exception above (width 100%, height auto).

## Home covers follow the original

Home cards (`src/pages/index.astro`) use the post's cover —
frontmatter `photos[0]`, falling back to the first image in the
post (`gallery[0]`, in document order) for a post with images but
no `photos` field, and to a plain dark title card when there is no
image at all (gear). Copied from the original front-page card:

- `._post_preview` margin: `5px 10px` — 10px side margins, never
  full-width edge to edge (an earlier round made the cards
  edge-to-edge with `margin: 0 -10px`; that was reverted
  2026-11-28).
- `._cover`: background `#202020`, `min-height: 200px`,
  `max-height: 493px`, `max-width: 748px`, `overflow: hidden`,
  `width: 100%`.
- `._placeholder`: `padding-bottom: 66%` — a 3:2 frame.
- Cover image: `width: 100%; height: auto; position: absolute;
  top: 50%; transform: translate(0%,-50%)` — fills the frame
  width-first, vertically centred, excess top/bottom cropped.
  No letterbox bars, no blurred extension.
- Loaded preview image opacity `0.5`
  (`._post_preview ._img-container img.loaded`), title overlaid
  centred on top in `#DDD`.

On top of that, the user's later decisions still apply: home
cards are single-column below 1920px — one cover per row on
mobile (`grid-template-columns: 1fr`) — and 2 columns at 1920px
and wider, each preview at least 720px wide (2026-12-31,
superseding the old "single column at every width, never a
2-column grid" rule, and the brief 1280px/960px version earlier
that day whose 462px columns were too small). In 2-column mode
the home/tag list container widens to `max-width: 1476px`
(720 + 720 + 12 gap + 12 outer padding each side;
`._content:has(.post-list)`; post pages and other content stay
768px), `.post-cards` becomes `1fr 1fr` with a 12px gap, per-card
side margins are removed so the inter-column gutter is a true
12px, and a 12px list padding keeps the outer gutter. The
container is capped at 1476px, so columns stay exactly 720px
and extra viewport width becomes centring margin. At exactly
1920px the container's left edge sits 222px from the viewport
edge and the first card at 234px, clear of the left-rail nav's
right-aligned text (ends at 228px; rail is 12.5% = 240px wide
at that width, spanning 8px..248px); column width is 720px, so
a 3:2 cover is 480px tall, inside the 493px max-height frame.
Below 1920px single-column covers are up to ~744px wide in the
768px container. Every cover
is the same size (the fixed 3:2 frame above). Cards are spaced
12px apart, with 12px above / 12px below the list (on top of
`._content`'s 40px top/bottom padding) and 12px card side
margins — the 4-point-grid version (2026-12-28) of the original
mobile feel, where `._post_preview { margin: 5px 10px }` stacks
covers with ~10px of white between them. Body side padding is
8px, preserving the previous 20px total screen inset. Reduced
from 48px earlier on 2026-12-28 at the user's request for less
spacing between covers; tag pages share the list and get the
same 12px. The title is
centred on the photo (horizontally and vertically), in monospace
at 80% size (20px, rounded to a whole px) with doubled padding
(`0 36px`), with the small excerpt underneath it in monospace
14px, colour #DDD — as in the original `posts_list.ejs` (title,
`<br>`, `<small class='_excerpt'>`). There is no "Open post" link,
no photo count and no date on the cover or the cards. The whole
home card is still a link to the post, though: the entire cover +
centred title is one `<a href="/<slug>/">` (with an `aria-label`,
a pointer cursor, a visible `:focus-visible` ring, and
`pointer-events: none` on the title overlay so nothing on top of
the cover can swallow the click). (The date still appears once, at
the bottom of the post body, as in the original Hexo theme.)
Posts with no excerpt in frontmatter (academy-of-sciences, gear)
show no excerpt line on the card, not a blank line. New posts need
a `photos: ["cover.jpg"]` entry for a specific cover; without one
the cover falls back to the first image in the post, and without
any image the post page falls back to a plain title and the card
to a plain title link.

**Post pages have no hero cover.** The original `post.ejs`
(`themes/custom/layout/post.ejs`) is just title, excerpt, then
content (`page.more`), date, and pagination — no cover photo.
An earlier round added a hero cover to post pages; it was
removed 2026-11-28. `PostPage.astro` now renders a plain
`._title` `<h1>` at the top, then the excerpt (monospace, as in
`post.ejs`), then the content. The excerpt is shown both here and
on the home cover cards (title + excerpt under it, as in the
original `posts_list.ejs`).

## Global nav — copied from the original

`BaseLayout.astro` renders the global nav on every page
(home, all posts, archives), copied from the original
`themes/custom/layout/_partial/nav.ejs` and
`themes/custom/source/css/nav.css` (included from `layout.ejs`):

- Brand `hnery` (link to `/`), bold, floated left; links
  `Archives` (`/archives/`) and `About` (`/about/`), floated
  right. Monospace (Menlo/Monaco/Consolas/Courier New), link
  colour `#666`, padding `8px`, list items on a
  `rgba(255,255,255,0.7)` background, `ul` margins `0 12px`
  (4-point grid, 2026-12-28).
- **Small screens — sticky on top:** `position: fixed; top: 0;
  z-index: 9999; width: 100%; min-width: 320px`, and the content
  gets `padding-top: 40px` (`._content`) so the nav never covers
  it. Content max-width `768px`.
- **Large screens — left-aligned:** `@media (min-width: 1100px)`
  the nav becomes a left column — `float: left; top: 70px;
  width: 12.5%; min-width: 140px; background: none`, items
  `float: none; text-align: right` (right-aligned text in the
  left column, as in the original).
- **Tags:** on post pages (the posts carry tags — e.g. `2016` has
  `photos`, `year`), the nav also shows the original `tags(+)` /
  `tags(-)` toggle: on small screens the tags list sits fixed at
  bottom-left and is hidden behind a tap (the `:target` trick —
  tapping `tags(+)` reveals them, `tags(-)` hides them); on large
  screens tags show inline under a `tags:` header. Each tag links
  to its dedicated tag page (`/tags/<tag>/`, see below).
  The home and archives pages have no tags, so the toggle only
  appears on post pages. Mobile tags are smaller (12px). When
  collapsed on mobile, nothing tag-related is visible outside
  `tags (+)` itself — the tag `<li>` wrappers are hidden too, so
  no empty margins peek out. Tag chips at all widths (2026-12-31,
  superseding solid `#b91c1c` desktop blocks / red-text-only
  mobile): translucent red `rgba(200,16,46,0.08)` background,
  `#c8102e` text, `border-radius: 8px`, `padding: 4px 8px`,
  inline-block hugging the text, never a full-width bar.
- **Archives page** (`/archives/`, `src/pages/archives.astro`):
  tags cloud, then month-year links only (December 2017, August
  2017, February 2017, January 2017), newest first — no posts
  inline (2026-12-31, superseding posts grouped inline under
  month headings). Clicking a month goes to
  `/archives/<year>/<month>/` (`src/pages/archives/[year]/[month].astro`,
  paths derived from post dates), header code chips
  `year = "2017"` `month = "December"`, then that month's posts
  as cover cards. Month-year links are grey chips with the same
  shape as the tag chips (translucent `rgba(102,102,102,0.08)`
  background, `#666` text, `border-radius: 8px`,
  `padding: 4px 8px`). No categories section (posts have none).
- **Tags:** on `/archives/` all tags are laid out horizontally,
  centred, wrapping to a new line when they overflow (flex row,
  `justify-content: center`, `flex-wrap: wrap`), translucent red
  rounded chips as above. No post counts are shown behind
  each tag — just the tag name. Clicking a tag navigates to its
  dedicated tag page (`src/pages/tags/[tag].astro`, one page per
  real frontmatter tag — best, food, london, me, newyork, photos,
  resume, sanfrancisco, year), which filters down to only that
  tag's posts, newest first, each shown with its hero cover — the
  same cover-card treatment as the home page (cover photo, centred
  title, link to the post). Tag page header (2026-12-31,
  superseding count-only): code chip `tag = "photos"` only — no
  "N posts tagged" count on tag or month detail — and the
  `< all archives` back link at the bottom, after the cards.
  Code chips: monospace
  14px, `#f2f2f2` background, `padding: 4px 8px`,
  `border-radius: 8px`, centred. No inline expand/collapse.

The home page has no `hnery` heading: the site title appears
only in the nav brand. The home page starts directly with the
post cover cards.

## Live-vs-preview alignment (2026-12-31)

The live site (this build) had drifted from the preview Space on
five surfaces; aligned at the user's direction: (1) translucent
red rounded tag chips at all widths (above); (2) post body text
matched to the preview — block `p`/`ul`/`ol`, `max-width: 640px`,
`margin: 16px auto`, `padding: 0 20px`, left, explicit 16px
system sans/1.6/`#444` (was `display:inline-block;width:auto`);
(3) single-image grid rows centred — lone cell spans the full
grid width and capped portraits shrink-wrap to
`600px × aspect-ratio` with auto inline margins (palace_gate
864×1152 → 450px wide centred, no `#f2f2f2` letterbox figure);
(4) archives month-year links only + month pages (above);
(5) `tag = "x"` / `year = "x"` `month = "December"` code-chip
headers (above).

## Switching layouts

One frontmatter line per post (in `src/content/posts/<slug>.mdx`):

```yaml
mediaLayout: grid       # default — original inline placement
mediaLayout: carousel   # each photo_grid block becomes a carousel, in place
mediaLayout: masonry    # each photo_grid block becomes a masonry, in place
```

Note the name: Astro reserves frontmatter `layout` for a layout
component, so the field is `mediaLayout`, not `layout`. Same one-line
switch, just a non-reserved name. **That frontmatter line is the
production way to choose a layout**: production defaults to the
original grid setup, and a post with `mediaLayout: carousel` (or
`masonry`) renders that way in the production build too.

The layout switcher UI is **dev-only** (2026-12-17): the `layout (+)`
hover menu in the nav renders only under `astro dev`
(`import.meta.env.DEV` in `BaseLayout.astro`) — the Muse preview
surface — and never in a production build, markup or script. In dev
it lives INSIDE the hovering global nav at its BOTTOM/END, after the
tags, as a hover menu revealing grid / carousel / masonry choices.
(The local prototype has no "preview (+)" toggle either — that was
Space-only and has been removed there too.)

All three layouts render **inline**, at the exact spot in the prose
where each image block originally appears — carousel and masonry are
NOT a gallery collected at the top of the post (that put every photo
above the text, so on mobile you scrolled past all the photos before
reading anything). Each `{% img_unveil %}` / `{% photo_grid %}` block
becomes, in place:

- **grid** — prose + inline `UnveilImage` / `PhotoGrid`, exactly as
  converted. Ships **no JavaScript**.
- **carousel** — each `PhotoGrid` block becomes a `Carousel` of just
  that block's images, in place. Paging is seamless and entirely
  inside the photo frame: prev/next buttons overlaid at the left/right
  edges, dot indicators and a per-block `n / total` counter overlaid
  at the bottom — no control bar below the frame and no thumbnail
  strip. The frame never changes size between slides (its aspect
  ratio is the FIRST photo's aspect ratio, slides cross-fade in the
  same frame with `object-fit: contain`, so nothing is cropped and
  the layout never jumps), and its height is dictated by that first
  image — column width / first-image aspect at full width, reined
  in only by a generous `min(1200px, 90vh)` cap for a very tall
  first image. The frame itself is centred in the page column: its
  width is `min(100%, cap × aspect)` with `margin-inline: auto`, so
  a portrait-first block is a narrow frame centred in the column,
  not a full-width stage with a narrow photo floating in it and the
  paging controls at the far edges — landscape blocks still fill
  the column. Portrait
  slides are centred in the frame, horizontally and vertically
  (`object-fit: contain` + `object-position: center center`), never
  top- or left-aligned. Transitions are a true cross-fade: the
  outgoing slide fades out while the incoming slide fades in,
  overlapping for 0.6s (the incoming slide sits above the outgoing
  one), never a hard cut and never a fade to a blank frame. Controls
  are hidden by default and only appear on hover / tap / focus, then
  fade back out 1 second after the last interaction (opacity
  transition, never `display: none`). They are also reshown on
  every slide transition — auto-scroll, arrow, dot, swipe, or
  keyboard — then fade back out 1 second later. If a carousel has
  never been navigated, it auto-advances one slide every 10 seconds
  — the clock starts when the island hydrates (when the carousel
  scrolls into view) and pauses while the tab is hidden. A thin,
  subtle progress bar (3px, translucent white) sits at the very
  bottom edge of the frame and fills over those 10 seconds, so it
  is apparent there is more to see; it resets on every slide change
  and disappears once a navigation stops auto-scroll. The first
  navigation (arrow, dot, swipe, or keyboard) stops auto-scroll for
  that carousel permanently; merely hovering to reveal the controls
  does not stop it. No filenames are shown anywhere in the
  carousel — no captions, no labels, no filename alt text (alt is
  just "Photo n of total"); the carousel doesn't even receive a
  filename. A lone `UnveilImage` stays a plain image —
  a 1-slide carousel with prev/next and a "1 / 1" counter would be
  over-chromed for a single photo. Each block carousel is a React
  island (`client:visible`, hydrating only when scrolled into view) —
  the **only** component that hydrates. Keyboard (←/→) is scoped per
  carousel, so arrow keys don't advance every carousel on the page,
  and swipe/drag still works.
- **masonry** — each `PhotoGrid` block becomes a masonry layout of
  just that block's images, in place (CSS columns; the grid's
  colspan/rowspan have no meaning there, so they are dropped — the
  images keep document order and real aspect ratios). Lone images
  stay plain `UnveilImage`s. Ships **no JavaScript**. **Nothing is
  ever cropped in masonry** — and nowhere else either (see "No photo
  is ever cropped" below): every image uses `object-fit: contain`
  and shows in full, letterboxed if needed.

The `/carousel/` and `/masonry/` routes force that layout regardless
of frontmatter — `/2017/carousel/`, `/2017/masonry/` (and the 2016
equivalents) show the same post, inline, in that layout. They are
**dev-only** comparison routes: `getStaticPaths` returns `[]` unless
`import.meta.env.DEV`, so production builds generate none of them
(20 production pages, not 38).

Technical note: the generated MDX deliberately does **not** import the
components. They are supplied by `src/layouts/PostPage.astro` via
`<Content components={{ UnveilImage, PhotoGrid, VideoUnveil }} />` —
that is what lets the layout swap `PhotoGrid`'s rendering
(`PhotoGrid` / `PhotoGridCarousel` / `PhotoGridMasonry`) without
touching the generated .mdx files. A locally-imported MDX component
would win over the `components` prop and could not be swapped.

## Adding a new post (terminal workflow)

```bash
# 1. Write src/content/posts/<slug>.mdx — frontmatter + markdown:
#    ---
#    title: "2026"
#    date: "2026-12-31 12:00:00"
#    tags: ["photos", "year"]
#    excerpt: "A year of photos"
#    photos: ["first-photo.jpg"]   # photos[0] is the cover (title centred on it)
#    gallery: ["first-photo.jpg", "second-photo.jpg"]
#    mediaLayout: grid
#    ---
#    Use <UnveilImage post="<slug>" file="…" /> and
#    <PhotoGrid post="<slug>" rows={[[{"file":"…","colspan":2}]]} />
#    in the body. (The components are supplied by PostPage; no imports
#    needed in the .mdx file.)
# 2. Put the photos in src/assets/posts/<slug>/ (flat, no subfolder).
#    (The blur placeholder is generated from the image at
#    build time — no small/ twin needed. Drop in one photo.)
# 3. npm run build   # check it builds, then:
# 4. git add . && git commit -m "Add 2026" && git push
#    (a push to master triggers .github/workflows/deploy.yml,
#    which builds the Astro site and deploys it to GitHub Pages)
```

## Missing images

**None.** The converter's audit (all 9 posts, re-run 2026-11-26):

- 2016: 40 images referenced, all present.
- 2017: 24 images referenced, all present.
- about: 1 referenced (`me.jpg`), present.
- academy-of-sciences: 11 referenced, all present.
- gear: 0 referenced — it has no image folder in the original, and
  the converter no longer errors on a missing folder.
- london: 9 referenced, all present.
- newyork-sights: 10 referenced, all present.
- peterluger: 1 referenced (`steak.jpg`), present.
- resume: 1 referenced (`sf.jpg`), present.
- On disk but unreferenced (copied anyway, so nothing is lost):
  `british-museum.jpg` (2017), `bigben_photo.jpg` (london, but it is
  the cover), `subway_w4.jpg` (newyork-sights, but it is the cover).

## Design fixes (2026-12-06) — assessment fixes 1–5

All in `src/layouts/BaseLayout.astro`, verified in the built `dist/` CSS:

1. **Type scale, explicit.** Post `h1` previously had no font-size rule
   and rendered at the browser default 32px — larger than the 20px
   home cover title. Now: post `h1` 26px, monospace, line-height 1.25,
   letter-spacing −0.01em; `h2` 21px, `h3` 18px, `h4` 16px bold;
   `.post-excerpt` 14px monospace; `._date` 13px monospace, `#666`
   (changed from `#888` in the P0 accessibility fixes below —
   `#888` was 3.54:1 and failed WCAG AA).
2. **Prose legibility.** Body and `._post_root` colour `#666` → `#444`
   (9.7:1 on white, AAA); post paragraphs `text-align: justify` →
   `left` (justified text with no hyphens made rivers, worst at
   mobile widths). Nav links and metadata stay `#666`.
3. **Cover scrim.** Home cover titles now sit over a bottom-to-top
   gradient (`rgba(0,0,0,0)` → `rgba(0,0,0,0.65)`) behind the
   title/excerpt block, so the 14px `#ddd` excerpt stays legible on
   bright/snow photos; barely visible on dark photos, and the photo
   itself is not lightened further (already 0.5 opacity).
4. **Local values kept as canonical** (cover 20px/14px, solid `#b91c1c`
   inline tag chips, archives chip 12px mobile, carousel cap
   `min(1200px, 90vh)` with viewport width cap, radii 0) — no change.
5. **One-row mobile nav, 44pt targets.** The `layout (+)` trigger now
   sits inline in the one top nav row on small screens (floated right,
   after About) instead of a second centred row; at 320px the four
   items are tight and may wrap, at 375px+ they fit. Trigger is 15px
   with a 44px tap area; its dropdown panel is right-aligned to the
   trigger. `tags (+)` opacity 0.3 → 0.6. Carousel arrows 36px → 44px;
   dots 8px → 10px with a 44px hit area (invisible `::after`,
   `inset: -17px`, so the dots don't spread apart); the counter moved
   from bottom-right to top-right so it can never overlap the dots
   or the progress bar. Note: the base `nav .layout-menu` rules come
   later in the stylesheet than the media blocks, so the media rules
   use a doubled class (`.layout-menu.layout-menu`) for the
   specificity to actually win — same-specificity media rules would
   lose to the later base rules.

## P0 accessibility fixes (2026-12-06) — critical-review fixes 1, 2, 4, 5 + reduced motion from 3

No pause button was added — the user explicitly declined one.

1. **Home order descending.** `src/pages/index.astro` sorted ascending
   (`a.data.date.localeCompare(b.data.date)`), so the home listed
   resume, about, 2016 … 2017 last. Now descending (`b…localeCompare(a…)`):
   2017, academy-of-sciences, london, newyork-sights, peterluger, gear,
   2016, about, resume — newest first, as in the preview and the original
   index order. Verified in `dist/index.html`.
2. **Skip link.** `BaseLayout.astro` renders
   `<a class="skip-link" href="#main">Skip to content</a>` as the first
   element in `<body>`, and `<main>` carries `id="main"`. The link is
   visually hidden (`top: -100px`) until keyboard focus, when it appears
   at the top-left with a 2px outline. `html { scroll-padding-top: 80px }`
   so a focused element near the top does not slide under the fixed nav
   (WCAG 2.4.1 / 2.4.11).
3. **Reduced motion only (no pause button).** `Carousel.tsx` reads
   `matchMedia('(prefers-reduced-motion: reduce)')` (live, via a change
   listener): under reduced motion there is no auto-scroll and no
   progress bar. `BaseLayout.astro` adds a global
   `@media (prefers-reduced-motion: reduce) { * { transition-duration:
   0.01ms !important; animation: none !important } }`, neutralising the
   0.6s cross-fade, the stage-width animation, and the controls fade.
   Verified in the built CSS (`dist/_astro/_slug_.css`) and carousel JS.
4. **Date colour.** `._date` was 13px `#888` (3.54:1, fails WCAG AA).
   Now `#666` (5.74:1, AA). No `#888` text remains in the source.
5. **Valid nav markup + tags toggle.** The tags list was invalid HTML —
   `<a>` wrapping an `<li>` as a direct child of `<ul>` — and its
   `:target` toggle dropped keyboard focus to `<body>` when the link hid
   itself. Now: `<li class="tags-toggle"><button class="tags-trigger"
   aria-haspopup="true" aria-expanded="false">tags (+)</button></li>`
   followed by `<li class="tag-item">` per tag, and the script toggles
   `.is-open` on the `<ul>` (same button/`aria-expanded` pattern as the
   layout menu). Opening moves focus to the first tag link; closing
   (toggle, Escape, or a click outside) moves focus back to the trigger.
   On mobile, collapsed, only the trigger shows; on desktop (≥1100px)
   the toggle is hidden and tags are always visible under the "tags:"
   header, as before. No `with-tags` / `without-tags` / `:target`
   remains in the source or the built output.

## Design fixes 6–9 (2026-12-17)

6. **Progress bar / dots visible on bright photos.**
   `BaseLayout.astro`: carousel dots get a thin dark edge —
   `box-shadow: 0 0 0 1px rgba(0,0,0,0.35), 0 1px 4px
   rgba(0,0,0,0.35)` (active dot 0.45/0.4). The progress bar
   track is now dark, `rgba(0,0,0,0.28)` with a
   `0 -1px 0 rgba(0,0,0,0.35)` top edge, and the fill is
   `rgba(255,255,255,0.9)` with the same edge — the old white
   fill on a translucent-white track vanished on white photos.
   Still subtle, no heavy scrim; no pause button.
7. **Excerpts on tag-page cards.** `src/pages/tags/[tag].astro`
   now renders cards exactly like home: centred title with the
   small excerpt underneath (`post-card-excerpt`) when the post
   has one, title alone when it doesn't. The header still just
   states the count ("N posts tagged" / "1 post tagged") and
   does not repeat the tag name.
8. **Home spacing actually 48px.** The 48px `.post-cards` gap
   was double-counted with list/card margins (~84px). Now
   `.post-list li { margin: 0 }` and `.post-card { margin:
   0 10px }` (10px side margins kept), so the gap alone is the
   true spacing between cover cards (also on tag pages, which
   share the card list). Superseded 2026-12-28: the gap was
   reduced 48px → 10px (and the list margin 48px/64px →
   10px/10px) at the user's request, matching the original
   `._post_preview { margin: 5px 10px }` mobile stack; then
   snapped to the 4-point grid the same day: 12px gap, 12px
   card side margins, 12px list margin (see below).
9. **Small pass.** (a) Plain gear card `#333` → `#202020`, the
   same dark grey as photo covers. (b) Prev/next pagination
   restored at the bottom of post pages (`PostPage.astro`),
   following the original `post.ejs`/`post.css`: below the
   date, monospace, `font-size: 0.8em`, `margin-top: 20px`;
   `._prev` on the right as "Title >" (the newer post) and
   `._next` on the left as "< Title" (the older post) — flex
   `space-between` instead of the original floats, so a lone
   link on the newest/oldest post keeps its original side.
   (c) Alt text is never the raw filename: `UnveilImage`
   prettifies it (`vancouver_fog.jpg` → "Vancouver fog");
   home/tag covers pass `alt=""` (decorative — the card link
   is aria-labelled). (d) Global focus outline:
   `a/button/[tabindex]/input/select/textarea:focus-visible
   { outline: 2px solid #666; outline-offset: 4px }` in
   `BaseLayout.astro` — previously only home cards had a
   visible ring.

## What is still a prototype, not the full migration

- **All 9 posts are now converted.** The `post_link` targets
  `/london/`, `/newyork-sights/` and `/peterluger/` resolve, and the
  internal markdown links in about (`/gear`, `/resume`) and
  newyork-sights (`/peterluger`, no trailing slash, as written in the
  original) resolve too.
- **Deploy (prepared, not yet live):** `.github/workflows/deploy.yml`
  builds the Astro site and deploys it to GitHub Pages on every push
  to `master` (and on manual `workflow_dispatch`), using
  `actions/checkout`, `withastro/action`, and `actions/deploy-pages`
  with `pages: write` / `id-token: write` permissions.
  `public/CNAME` contains `hnerylnug.com` (apex, matching the existing
  repo CNAME), and `astro.config.mjs` `site` is
  `https://hnerylnug.com`. To go live: merge the migration PR, then in
  repo Settings → Pages switch the source from the `gh-pages` branch
  to **GitHub Actions** — that switch is the cutover; no DNS change is
  needed, as the domain already points at GitHub Pages. Until then the
  live site still serves the old Hexo build. Rollback: switch the
  Pages source back to the `gh-pages` branch (kept untouched), or
  revert the merge — the Hexo history remains in the repo. The old
  Hexo deploy was `hexo deploy` → `gh-pages` branch.
- **No analytics:** the old UA-92605645-1 Google Analytics ID is dead
  and is not carried over.
- **No archives/tags pages** yet (the Hexo nav had Archives / About).
- **Design is faithful, not new:** monospace headings
  (Menlo/Monaco/Consolas), max-width 768px, centred
  640px text column, generous heading margins — copied from the
  original `post.css`. Any redesign is a separate, describable step.
  Two deliberate legibility deviations from the original (2026-12-06,
  design-assessment fixes 1–2): prose is `#444` and left-aligned,
  not `#666` justified; see "Design fixes (2026-12-06)" below.
- `dist/` is 50 MB in this prototype because Astro keeps the original
  JPGs alongside the generated WebP variants (297 optimised images);
  the real site can drop the original JPGs from the served output
  if size matters.


## 4-point spacing grid (2026-12-28)

All margin / padding / gap spacing in `src/` is divisible by 4.
Cover gutter is 12px (gap, card side margins, list margin);
body side padding is 8px, so the total screen inset stays 20px.
Photo gutters are 12px (grid/masonry gap, single-photo margins;
grid/masonry container side margin 4px). Compact UI padding
(nav links, chips, carousel counter) snapped to 8px/4px to
preserve fit; typographic rhythm snapped up (15px → 16px,
30px → 32px). Documented exceptions, not spacing: the carousel
dot hit-area `inset: -17px` (10px dot + 17px each side = the
44px tap target), the 3px progress bar, border/outline widths,
font sizes, and layout geometry (768px/748px widths, 493px
cover max-height, 10px dot size, 10px counter radius).

## Cover half-image fix (2026-12-31)

Home/tag/month cover photos showed only the middle of the image.
Cause: UnveilImage's Astro-scoped styles are inlined after the
BaseLayout stylesheet and [data-astro-cid] boosted them to tie
.post-card-media .unveil specificity, so component rules won on
order (figure margins/photo aspect, img height:100%/inset:0)
while object-fit:none from BaseLayout still applied — the photo
rendered at intrinsic variant size centred in the 3:2 frame.
Fix: .post-card-media figure.unveil selectors (higher
specificity regardless of order) and object-fit:cover on both
cover layers. In-body photos keep contain/no-crop.

## Mobile layout alignment (2026-12-31)

Below 1100px: body side padding 0 (cover inset true 12px, was
8+12=20px); fixed nav pinned left/right 0 width auto with ul
margins 0 12px so nav item backgrounds align with cover edges
and don't peek into gutters (was width:100% offset by body
padding); nav links inline-block, content padding-top 64px
(first cover at 76px, ~22px clear under ~54px nav bottom);
content padding-bottom 96px so floating tags(+) (left/bottom
12px) doesn't crowd the last element. PhotoGrid/Masonry side
margins 12px on mobile. Pullquote (Peter Luger restaurant
info) right-aligned, right edge at prose 20px padding; post
footer date + prev/next clear floats, always below content.
Desktop unchanged.

## Mobile overflow/footer/tags fix (2026-12-31)

Peter Luger pullquote: below 760px block (float none), max-width
calc(100% - 24px), margin 20px 12px, text-align right,
box-sizing border-box, overflow-wrap anywhere — the 45% float
was narrower than the monospace URL min-content and caused
horizontal scroll. >=760px float right, max-width
min(45%, calc(100% - 24px)). Post footer date + pagination:
max-width 640px, margin-inline auto, padding 0 20px, border-box
(prev/next text 32px from mobile viewport edge). Floating tags
mobile: fixed left/bottom 12px with ul margin 0 (was left 12 +
ul margin 12 = 24px), gap 8px, li background transparent,
trigger translucent-white rounded chip padding 4px 8px
min-height 32px; expanded tag chips keep translucent red
4px 8px. Desktop rail unchanged.

## Footer width + dark mode (2026-12-31)

Prev/next footer links each max-width 44% (flex 0 1 44%), gap
24px; arrows bound to adjacent word with &nbsp; so < / > never
wraps alone. Dark mode via prefers-color-scheme (system only,
no toggle, preview tokens): CSS variables on :root, light values
unchanged (#444 on white, translucent red tags, #f2f2f2 faint);
dark --bg #171717, --ink #b5b5b5, --ink-strong #e2e2e2,
--muted/--month #a8a8a8, --nav-chip rgba(23,23,23,0.78),
--tag-bg rgba(255,122,122,0.14), --tag #ff7a7a,
--month-bg rgba(168,168,168,0.14), --faint #242424,
--focus #b5b5b5; color-scheme: light dark. Cover frame/scrim
and carousel over-photo controls unchanged in both schemes.

## Silent-drift alignment to preview staging (2026-12-31)

User: "Yeah align silent drift values." Production values moved
to preview: nav 15px/1.4, link padding 12px, ink colour
(--ink-strong, was 16px/1.6 #666), rail li margin 8px, rail
tags margin-top 32px / padding-right 4px (was 60/12); tag/month
chips 15px desktop / 12px mobile, line-height 1.4, min-height
28/24px; archives h3 24px ink (was ~18.7px #666); prev/next
14px (was 12.8px), back link 14px (was 16px), date #595959
(--date; dark #a8a8a8) margin-top 28px; h5 15px / h6 14px,
h2/h3 margin-top 44px, headings padding 0 12px in the 640px
column (0 24px mobile, matching preview's 12+12 inset since
production body padding is 0 there); single-photo mobile inset
24px, grid/masonry mobile inset 16px (desktop unchanged);
inline code faint mono chip, blockquote left rule, hr --line,
list item margin 4px, body links ink + underline; cover title
#fff letter-spacing -0.5px, excerpt #eee line-height 1.55
(cover opacity 0.5 / no border unchanged); focus outline
accent --focus #8a5a12 light / #e0aa4e dark, offset 2px.
Unchanged by decision: portrait 600px cap, post order, alt
text, no all-posts link, right-aligned unboxed pullquote,
96px mobile bottom clearance, month 2-column, footer 44% cap.
