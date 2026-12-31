// Carousel.tsx — the carousel layout, as a React island (client:visible).
// This is the ONLY component on the site that hydrates. Grid and masonry
// pages ship no JavaScript at all.
//
// Images are passed in as plain data (resolved in the .astro page with
// getImage / import.meta.glob, so the island itself needs no Astro APIs):
//   { src, srcSet, blurSrc, width, height }
// No filenames are passed in at all — nothing in the carousel shows,
// labels, or uses a filename as a caption or alt text.
//
// Seamless paging: all controls live INSIDE the photo frame, overlaid
// on the image — prev/next buttons at the left/right edges, dot
// indicators and a "n / total" counter at the bottom. There is no
// control bar below the frame, and no thumbnail strip.
// The frame HEIGHT is fixed for the whole block, dictated by the
// FIRST photo: at full column width the height is column width /
// first-image aspect, reined in only by the generous cap
// (min(1200px, 90vh)). The frame WIDTH is dynamic per slide:
// width = fixed height × the CURRENT slide's aspect ratio, so each
// photo fills the frame at its own aspect — no cropping, no
// letterbox bars. The width animates over the same 0.6s as the
// cross-fade, so the frame widens/narrows gracefully instead of
// jumping. The width is capped at the viewport (100vw − 24px), not
// at the 768px text column: a wider slide after a square first
// frame (e.g. Zaanse Schans: square, square, then 4:3) needs
// height × 1.334 = 1024px at full-column height, which is wider
// than the column — capping at the column would make widening
// mathematically impossible for exactly that case. The frame stays
// centred on the page (left: 50% + translateX(-50%) in BaseLayout),
// and the body has overflow-x: hidden, so the breakout can never
// cause a horizontal scrollbar. On a narrow phone the viewport cap
// is what binds, so a wider slide stays column-width there —
// widening past the viewport is physically impossible without
// shrinking the height. Every slide is stacked in the same frame
// and cross-fades in/out, so paging doesn't shift the layout
// vertically. Slides use ASPECT-FILL: each slide fills the stage
// exactly (inset: 0, width/height 100%, object-fit: cover on the
// image), and ONLY the container (stage) sizing animates — stage
// height stays fixed on the first image, stage width animates over
// the same 0.6s as the cross-fade to height x the current slide's
// aspect ratio. Nothing per-slide is sized or animated: no
// per-slide final width, no overflow-clip reveal. (The previous
// approach sized each slide to its own final width up front and
// let the stage reveal/clip it — that made the outgoing photo
// appear to zoom in to match the destination photo during the
// transition.) In the settled state the stage width equals height
// x the active slide's aspect, so cover and contain are
// pixel-identical — the photo fills the frame exactly, no crop,
// no letterbox. Mid-transition the photo fills the frame (cover)
// as the container resizes, so there are no letterbox bars at any
// point. The one exception is the viewport cap on a narrow phone:
// a wider slide's final width is capped at 100vw - 24px, so there
// the photo letterboxes as before, in the settled state as well as
// during the transition.
// The frame is centred in the page column: its width is
// min(100%, cap * stageAspect) with margin-inline: auto, so a
// portrait-first block is a narrow frame centred in the column —
// not a full-width stage with a narrow photo floating in it. The
// stage also carries --stage-aspect (same value) so the CSS width
// calc can use it. Portrait slides are centred in the frame, both
// horizontally and vertically (object-fit: cover +
// object-position: center center on the slide images, inside the
// fixed-height frame), so a tall portrait never sits top- or
// left-aligned inside the frame.
//
// Controls: hidden by default. They appear on hover / tap / focus and
// fade back out 1 second after the last interaction (opacity only, so
// the fade is smooth). They are also reshown on EVERY slide
// transition — auto-scroll, arrow, dot, swipe, or keyboard — and then
// fade back out 1 second later, just as after hover/interaction.
// Prev/next buttons, dot indicators, left/right arrow keys,
// swipe/drag (touch + pointer), and a "n / total" counter.
//
// Cross-fade: when the slide changes, the outgoing slide fades OUT
// while the incoming slide fades IN, overlapping for 0.6s — the
// incoming slide sits above the outgoing one (z-index) so it fades
// in over it, never a hard cut and never a fade to a blank frame.
// The frame height stays fixed throughout, so there is no layout jump.
//
// Auto-scroll: while a carousel has never been navigated, it advances
// one slide every 10 seconds — unless the user has
// prefers-reduced-motion set, in which case it never auto-scrolls.
// The clock starts when the island hydrates
// (client:visible, so when the carousel scrolls into view). The first
// navigation — arrow, dot, swipe, or keyboard — stops auto-scroll for
// that carousel permanently; it never resumes. Hovering / tapping to
// reveal the controls does NOT stop it — only navigating does, so a
// mouse merely passing over the photo doesn't kill the slideshow.
//
// Progress bar: while auto-scroll is active, a thin bar at the very
// bottom edge of the frame fills over the same 10 seconds, so it is
// apparent there is more to see. It is driven by requestAnimationFrame
// (updating the fill's width directly, not React state, so it doesn't
// re-render 60x/second), resets on every slide change, pauses while
// the tab is hidden (in step with the interval above, which skips
// ticks while hidden), and disappears entirely once a navigation
// interaction stops auto-scroll for good.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface CarouselImage {
  src: string;
  srcSet?: string;
  // Build-time-generated 20px placeholder from the large image, or
  // null when it could not be generated — then the slide shows the
  // plain stage background until the large image loads.
  blurSrc: string | null;
  width: number;
  height: number;
}

const AUTO_SCROLL_MS = 10000;
const CONTROLS_FADE_MS = 1000;

export default function Carousel({
  images,
  stageAspect,
}: {
  images: CarouselImage[];
  stageAspect: number;
}) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  // Has this carousel ever been navigated? Once true, auto-scroll stops.
  const [interacted, setInteracted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  // Reduced motion (WCAG 2.3.3): when the OS asks for it, there is
  // no auto-scroll and no progress bar. The cross-fade / width
  // animation is also neutralised by the global reduced-motion CSS
  // rule in BaseLayout.astro. No pause button is added — the user
  // explicitly declined one; reduced-motion users simply get a
  // static carousel they page manually.
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const startX = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  // Fixed stage height (px), measured from the column width once the
  // island hydrates: min(column width / first-image aspect,
  // min(1200px, 90vh)) — the first image's height, as rendered.
  // Plus the viewport width, so the per-slide width can be capped
  // at the viewport instead of the column. Re-measured on resize.
  const [dims, setDims] = useState<{ height: number; vw: number } | null>(
    null,
  );
  useEffect(() => {
    const measure = () => {
      const el = rootRef.current;
      if (!el) return;
      const w = el.clientWidth;
      if (w <= 0) return;
      setDims({
        height: Math.min(w / stageAspect, Math.min(1200, window.innerHeight * 0.9)),
        vw: window.innerWidth,
      });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [stageAspect]);
  const hideTimer = useRef<number | null>(null);
  // Skip the reshow effect on the initial mount (index 0): the
  // controls start hidden, and only appear on hover/interaction or
  // on a real slide change.
  const isFirstSlide = useRef(true);
  const total = images.length;

  const go = useCallback(
    (delta: number) => setIndex((i) => (i + delta + total) % total),
    [total],
  );
  const goTo = useCallback((i: number) => setIndex(i), []);

  // Show the controls, then fade them out 1s after the last interaction.
  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(
      () => setControlsVisible(false),
      CONTROLS_FADE_MS,
    );
  }, []);

  // Reshow the controls on EVERY slide transition — auto-scroll,
  // arrow, dot, swipe, or keyboard — then fade them back out 1s
  // later, just as after hover/interaction. This covers the
  // auto-scroll path, which changes the index directly and never
  // goes through navigate()/jumpTo(). Skipped on the initial mount.
  useEffect(() => {
    if (isFirstSlide.current) {
      isFirstSlide.current = false;
      return;
    }
    showControls();
  }, [index, showControls]);

  // A navigation interaction stops auto-scroll for good.
  const stopAutoScroll = useCallback(() => setInteracted(true), []);

  // Navigation entry points: stop auto-scroll, reveal controls, move.
  const navigate = useCallback(
    (delta: number) => {
      stopAutoScroll();
      showControls();
      go(delta);
    },
    [go, showControls, stopAutoScroll],
  );
  const jumpTo = useCallback(
    (i: number) => {
      stopAutoScroll();
      showControls();
      goTo(i);
    },
    [goTo, showControls, stopAutoScroll],
  );

  // Auto-scroll: advance every 10s while never navigated. Paused while
  // the tab is hidden; cleared on unmount or on first navigation.
  // Never starts under prefers-reduced-motion.
  useEffect(() => {
    if (interacted || total <= 1 || reducedMotion) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((i) => (i + 1) % total);
    }, AUTO_SCROLL_MS);
    return () => window.clearInterval(id);
  }, [interacted, total, reducedMotion]);

  // Progress bar: fill over the same 10s as the auto-scroll interval.
  // Resets (width back to 0) on every slide change — the effect re-runs
  // on `index` — and pauses while the tab is hidden, in step with the
  // interval above. Updates the fill's width directly via its ref, so
  // the 60fps tick never triggers a React re-render. When auto-scroll
  // stops (interacted), the bar unmounts with the JSX below.
  useEffect(() => {
    if (interacted || total <= 1 || reducedMotion) return;
    const fill = progressFillRef.current;
    if (!fill) return;
    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    fill.style.width = '0%';
    const tick = (now: number) => {
      if (!document.hidden) elapsed += now - last;
      last = now;
      fill.style.width = `${Math.min((elapsed / AUTO_SCROLL_MS) * 100, 100)}%`;
      if (elapsed < AUTO_SCROLL_MS) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, interacted, total, reducedMotion]);

  // Clear the controls-fade timer on unmount.
  useEffect(
    () => () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    },
    [],
  );

  // Keyboard: only this carousel, and only when the reader is interacting
  // with it (focused inside it, or hovering it). A post now has one
  // carousel per photo_grid block, so an unscoped global listener would
  // advance every carousel on the page at once on a single arrow press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = rootRef.current;
      if (!el) return;
      const active = document.activeElement;
      const interacting =
        (active !== null && el.contains(active)) || el.matches(':hover');
      if (!interacting) return;
      if (e.key === 'ArrowLeft') navigate(-1);
      if (e.key === 'ArrowRight') navigate(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    // Any tap on the frame reveals the controls, even without a swipe.
    showControls();
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 50) navigate(dx < 0 ? 1 : -1);
    startX.current = null;
  };

  if (total === 0) return null;

  // Dynamic stage width, per slide: fixed height x the CURRENT
  // slide's aspect ratio, capped at the viewport (100vw - 24px).
  // Before hydration/measurement (dims null) the CSS fallback in
  // BaseLayout sizes the stage from the first image's aspect, so
  // the first slide renders correctly with no layout shift; once
  // measured, the inline height/width take over and the width
  // animates (transition: width 0.6s in BaseLayout) on every slide
  // change. A slide narrower than the first narrows the frame; a
  // wider one widens it, up to the viewport. The slides themselves
  // are aspect-fill (inset: 0, object-fit: cover) — they fill the
  // stage at whatever width it is mid-animation; only the stage
  // width animates.
  const currentAspect = images[index].width / images[index].height;
  const stageWidth =
    dims === null
      ? undefined
      : Math.min(dims.height * currentAspect, dims.vw - 24);
  return (
    <div
      className={`carousel${controlsVisible ? ' is-controls-visible' : ''}`}
      ref={rootRef}
      tabIndex={0}
      onMouseEnter={showControls}
      onMouseMove={showControls}
      onTouchStart={showControls}
      onFocusCapture={showControls}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      role="region"
      aria-roledescription="carousel"
      aria-label="Photo carousel"
    >
      <div
        className="carousel-stage"
        style={
          {
            aspectRatio: `${stageAspect}`,
            '--stage-aspect': stageAspect,
            // Fixed height + dynamic width once measured; aspect-ratio
            // is inert once both are set explicitly, and stays as the
            // pre-hydration fallback while dims is null.
            ...(dims === null
              ? {}
              : {
                  height: `${dims.height}px`,
                  width: `${stageWidth}px`,
                }),
          } as React.CSSProperties
        }
      >
        {images.map((img, i) => {
          const isActive = i === index;
          return (
            <div
              key={i}
              className={`carousel-slide${isActive ? ' is-active' : ''}`}
              aria-hidden={!isActive}
            >
              {img.blurSrc && (
                <img
                  className="carousel-blur"
                  src={img.blurSrc}
                  alt=""
                  aria-hidden="true"
                />
              )}
              <img
                className={`carousel-large${loaded[i] ? ' is-loaded' : ''}`}
                src={img.src}
                srcSet={img.srcSet}
                sizes="(max-width: 768px) 100vw, 748px"
                alt={isActive ? `Photo ${i + 1} of ${total}` : ''}
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
                onLoad={() => setLoaded((m) => ({ ...m, [i]: true }))}
              />
            </div>
          );
        })}
        <button
          type="button"
          className="carousel-nav carousel-nav--prev"
          onClick={() => navigate(-1)}
          aria-label="Previous photo"
        >
          ‹
        </button>
        <button
          type="button"
          className="carousel-nav carousel-nav--next"
          onClick={() => navigate(1)}
          aria-label="Next photo"
        >
          ›
        </button>
        <div className="carousel-dots" role="tablist" aria-label="Choose photo">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Go to photo ${i + 1} of ${total}`}
              className={`carousel-dot${i === index ? ' is-active' : ''}`}
              onClick={() => jumpTo(i)}
            />
          ))}
        </div>
        <span className="carousel-counter" aria-live="polite">
          {index + 1} / {total}
        </span>
        {/* Auto-scroll progress: thin bar at the very bottom edge of
            the frame, filling over the 10s until the next slide.
            Always visible while auto-scroll is active (unlike the
            controls, which fade out) — that is what signals there
            is more to see. Hidden once a navigation interaction
            stops auto-scroll for good. */}
        {!interacted && total > 1 && !reducedMotion && (
          <div className="carousel-progress" aria-hidden="true">
            <div ref={progressFillRef} className="carousel-progress-fill" />
          </div>
        )}
      </div>
    </div>
  );
}
