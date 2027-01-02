import type { HeroCollageGlyph } from './heroCollage'

/**
 * The three drawn tile marks: code brackets, a double helix, an open book.
 *
 * π is the fourth tile's mark and is deliberately *not* here — it is set as text,
 * because the Greek letter at 28px bold is the icon, and anything stroked into a
 * 24×24 grid comes out looking like a T.
 *
 * Drawn here as plain paths rather than pulled from an icon package: the site
 * carries no icon dependency (`SubjectIcon.tsx` says the same thing and keeps to
 * the same convention), and three marks are not a reason to add one. One 24×24
 * grid, `currentColor`, at the stroke weight of the label beneath it, so a tile
 * only has to set `color` once and every mark reads white on any fill.
 */

const GLYPHS: Record<HeroCollageGlyph, React.ReactNode> = {
  /* </> */
  code: (
    <>
      <path d="M8.5 8 4 12l4.5 4" />
      <path d="M15.5 8 20 12l-4.5 4" />
      <path d="M13.5 5.5 10.5 18.5" />
    </>
  ),
  /* A double helix: two strands crossing twice, with the rungs between them. */
  dna: (
    <>
      <path d="M7 3c0 4.4 10 5.6 10 10S7 18.6 7 21" />
      <path d="M17 3c0 4.4-10 5.6-10 10s10 3.6 10 8" />
      <path d="M8.4 7h7.2" />
      <path d="M9.6 11.2h4.8" />
      <path d="M8.4 17h7.2" />
    </>
  ),
  /* An open book. */
  book: (
    <>
      <path d="M3.5 5.5h7a2.5 2.5 0 0 1 2 1 2.5 2.5 0 0 1 2-1h6v12h-6a2.5 2.5 0 0 0-2 1 2.5 2.5 0 0 0-2-1h-7Z" />
      <path d="M12.5 7v12" />
    </>
  ),
}

/** One tile's mark, sized by the caller. */
export function HeroCollageGlyphIcon({
  glyph,
  className,
}: {
  glyph: HeroCollageGlyph
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {GLYPHS[glyph]}
    </svg>
  )
}