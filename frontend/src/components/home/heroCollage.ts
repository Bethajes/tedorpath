/**
 * The photographs and tiles in `<HeroCollage />`.
 *
 * Configuration only — no JSX, no styles. The layout lives in
 * `HeroCollageFrames.css`, keyed by the `slot` and `id` values below, and the
 * glyphs are drawn in `HeroCollageGlyphs.tsx`.
 *
 * THE PHOTOGRAPHS. Three real files under `public/homepage_images`, and they are
 * square (1024×1024) because every frame in this composition is wider than it is
 * tall: `object-fit: cover` therefore crops the two sides' worth of nothing and
 * the top and bottom of each, which is why the frames' crop is stated once in the
 * stylesheet rather than per photograph. `object-position: center 30%` biases the
 * crop upward, which is where all three faces are.
 *
 *   main  the learner at her desk. She is the subject and the largest frame, so
 *         it is the one that has to hold up at 72% of the composition's width.
 *   top   the tutor. Dead centre in his photograph, so a centred crop is right.
 *   bot   the learner on a call. Her face sits right of centre; at 33% of the
 *         width the frame is still wide enough to keep it.
 *
 * NOTHING HERE IS A CLAIM. No names, no credentials, no universities, no ratings
 * and no counts. These are photographs of learning, and neither this component
 * nor the page it sits on says anything about who they are of (Requirement 14).
 */

/** Which position and size in the composition a photograph takes. */
export type HeroCollageSlot = 'main' | 'top' | 'bot'

/**
 * Which mark a floating tile carries.
 *
 * `pi` is absent on purpose: it is set as text rather than drawn, because the
 * Greek letter at 28px bold *is* the icon, and a hand-drawn approximation of it
 * in a 24×24 stroke grid reads as a T. See `HeroCollage.tsx`.
 */
export type HeroCollageGlyph = 'code' | 'dna' | 'book'

export interface HeroCollagePhoto {
  /** Stable identity for the list, and the styling hook for the frame. */
  id: string
  src: string
  alt: string
  /** Size and position hook in the stylesheet. */
  slot: HeroCollageSlot
  /**
   * `eager` for the frame above the fold that the eye lands on first. The other
   * two are in the same screen but are smaller and are read second, so they wait
   * their turn.
   */
  eager: boolean
}

/**
 * All three are described rather than one. They are three photographs of the same
 * subject and a visitor who cannot see them is owed all three — a learner at
 * work, the tutor who meets them, and a lesson happening over a screen is a
 * description of this page's argument, and it is the one thing the collage says
 * that the headline does not.
 *
 * FILE FORMAT, AND WHY IT IS NOT THE ORIGINAL. Each `*-new.png` is a 1024×1024
 * PNG of about 800KB, which is 2.3MB of image on the critical path of the first
 * screen — and the frames do not need it. The largest renders at roughly 440 CSS
 * pixels and its photograph is then over-covered to 140% by the counter-skew, so
 * it asks for about 610 pixels of source; 900–1024 keeps headroom for a wider
 * collage and for the small frames at 2× without being wasted. WebP at quality 82
 * brings the three to 280KB.
 *
 * This is the same trade `heroPhotos.ts` already makes with `learners-hero.webp`,
 * and it is why the PNGs are still in `public/` rather than deleted: they are the
 * source these were re-encoded from, and a future crop at a larger size wants the
 * original rather than another generation loss.
 */
export const HERO_COLLAGE_PHOTOS: readonly HeroCollagePhoto[] = [
  {
    id: 'learner',
    src: '/homepage_images/learners-hero-new.webp',
    alt: 'A student in an orange sweater smiling as she writes in a notebook beside an open laptop',
    slot: 'main',
    eager: true,
  },
  {
    id: 'tutor',
    src: '/homepage_images/tutor-new.webp',
    alt: 'A tutor in glasses and a navy shirt smiling and gesturing with a marker in his hand',
    slot: 'top',
    eager: false,
  },
  {
    id: 'lesson',
    src: '/homepage_images/online-student-new.webp',
    alt: 'A student wearing headphones smiling at a laptop showing her tutor on the screen',
    slot: 'bot',
    eager: false,
  },
] as const

export interface HeroCollageTile {
  /** Stable identity for the list, and the styling hook for the tile. */
  id: string
  /** The subject name under the tile. */
  label: string
  /**
   * The mark on the tile. `null` means the Greek letter π, which is set as text
   * rather than drawn — see `HeroCollageGlyph`.
   */
  glyph: HeroCollageGlyph | null
}

/**
 * Four tiles: the marketplace's range at a glance, next to photographs of the
 * people who teach it.
 *
 * Colour is CSS, not a class name here, because these are gradients and Tailwind
 * finds utilities by reading the source — a `from-${…}` template produces no
 * utility at all. `.hx-tile--{id}` in `HeroCollageFrames.css` carries the fill,
 * which is also why the ids are spelled out rather than numbered.
 *
 * Two blues, a purple and the site's one orange: a gradient per tile, because
 * four flat fills at one size read as four unrelated swatches rather than as four
 * tiles of a set.
 */
export const HERO_COLLAGE_TILES: readonly HeroCollageTile[] = [
  { id: 'mathematics', label: 'Mathematics', glyph: null },
  { id: 'programming', label: 'Programming', glyph: 'code' },
  { id: 'science', label: 'Science', glyph: 'dna' },
  { id: 'languages', label: 'Languages', glyph: 'book' },
] as const

/** The sign-off, in two lines. */
export const HERO_COLLAGE_SIGNOFF: readonly string[] = [
  'Better Learning',
  'Brighter Future',
]