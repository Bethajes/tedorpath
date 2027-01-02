import { cn } from '@/lib/cn'

import { HeroCollageGlyphIcon } from './HeroCollageGlyphs'
import {
  HERO_COLLAGE_PHOTOS,
  HERO_COLLAGE_SIGNOFF,
  HERO_COLLAGE_TILES,
} from './heroCollage'

import './HeroCollageFrames.css'

/**
 * The hero's right-hand collage: three slanted photographs of the people the
 * marketplace is about, floating straight onto the hero's blue gradient, ringed
 * by the four subjects it covers and the brand's orange marks.
 *
 * THERE IS NO BOX. No container background, no border, no radius, and
 * `overflow: visible` — the photographs sit directly on the hero's own gradient.
 * An earlier version wrapped the whole composition in a masked navy card, which
 * put a visible rounded rectangle around the collage and made it read as a card
 * that happened to contain photographs. The only shape here that is not a
 * photograph is the blob, and that is a soft organic mass behind the main frame,
 * not a container.
 *
 * THE SKEW, AND WHY THE PHOTOGRAPHS ARE COUNTER-SKEWED.
 *
 * Each frame is a slanted parallelogram: `rotate(--rot) skewX(--skew)`. The
 * frame's own `border-radius` is skewed along with it, which is what gives the
 * corners their slanted organic curve instead of a rounded rectangle that has
 * merely been tipped over — a radius applied after the transform cannot do that,
 * and the shape is the point of the composition.
 *
 * The photograph inside each frame carries the exact inverse —
 * `skewX(+14deg) rotate(+8deg)`, reversed order, opposite signs — so the picture
 * comes out square and undamaged while the frame leans. Both halves read the same
 * two custom properties, so they cannot drift apart: change `--rot` and every
 * photograph stays straight. The inverse drags the picture's own corners back out
 * of the frame's parallelogram, which is why the image is 140% of the frame's box
 * — enough over-cover that the skew's displacement can never reach an edge and
 * show background through it.
 *
 * THE GAPS BETWEEN FRAMES are not spacing. The three frames overlap by design —
 * that is what makes them read as one arrangement rather than as three pictures
 * side by side — so the separation is a border in the page's own navy, which puts
 * a slice of background between any two frames that touch and reads as a gap
 * without moving anything.
 *
 * NOTHING HERE STATES A FACT. The tiles name subject areas and nothing else, and
 * the sign-off is the brand's voice rather than a promise: no count, no rating, no
 * response time and no tutor's name anywhere in the component (Requirement 14).
 */

export interface HeroCollageProps {
  className?: string
}

export function HeroCollage({ className }: HeroCollageProps) {
  return (
    <div className={cn('hx', className)}>
      {/* The ground the main frame stands on: one soft organic mass, behind it. */}
      <span aria-hidden="true" className="hx-blob" />

      {/*
        The photographs, in the order they are meant to be read: the learner
        behind, the tutor and the lesson hanging across her right edge.
      */}
      {HERO_COLLAGE_PHOTOS.map((photo) => (
        <figure key={photo.id} className={cn('hx-frame', `hx-frame--${photo.slot}`)}>
          <img
            src={photo.src}
            alt={photo.alt}
            /* The sources are 1024×1024. These are the ratio hint only — the
               frame's own box is what reserves the space, and the stylesheet's
               counter-transform and `object-fit` decide what is actually seen. */
            width={1024}
            height={1024}
            loading={photo.eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={photo.eager ? 'high' : 'auto'}
          />
        </figure>
      ))}

      {/*
        The orange marks, in one overlay so the three arcs and the plane share a
        stroke weight and a colour. It is `pointer-events: none` and sits behind
        the tiles: an orange stroke 3px wide drawn across a photograph lands on
        somebody's face, so every arc here is routed through navy.
      */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 1000"
        fill="none"
        preserveAspectRatio="none"
        className="hx-arcs"
      >
        {/* Over the top of the main frame, from beside the Mathematics tile. */}
        <path d="M296 88C374 22 522 2 664 26" />
        {/* Down the right edge, below the Programming tile. */}
        <path d="M1170 434C1162 502 1138 562 1104 610" />
        {/* Under the main frame's bottom-left, Science toward Languages. */}
        <path d="M132 852C262 896 420 892 568 840" />
      </svg>

      {/*
        The paper plane, thrown up and to the right: the logo's own upward
        gesture, and the only thing in the composition that moves off-axis. The
        dashed arc behind it is the line it flew along.
      */}
      <span aria-hidden="true" className="hx-plane">
        <svg viewBox="0 0 120 120" fill="none">
          <path
            className="hx-plane-trail"
            d="M18 104C34 82 58 62 88 48"
          />
          <path d="M104 12 26 44l30 12 12 30Z" fill="currentColor" />
          <path className="hx-plane-fold" d="M56 56 104 12" />
        </svg>
      </span>

      {/*
        The four subject tiles.

        The wrapper is `pointer-events: none`, which is what lets a tile sit over
        a photograph without taking the hover meant for the frame underneath — a
        decoration must never intercept a pointer aimed at a picture. The labels
        are real content and stay in the accessibility tree; the marks beside a
        word that already says what they are are hidden.
      */}
      <div className="hx-tiles">
        {HERO_COLLAGE_TILES.map((tile, index) => (
          <div
            key={tile.id}
            className={cn('hx-tile', `hx-tile--${tile.id}`)}
            /* Staggered by index rather than by id, so adding a tile at the end
               does not reshuffle the ones before it. */
            style={{ animationDelay: `${index * 0.6}s` }}
          >
            <span aria-hidden="true" className="hx-tile-face">
              {tile.glyph ? (
                <HeroCollageGlyphIcon glyph={tile.glyph} className="hx-tile-icon" />
              ) : (
                /* π as text, not as a drawing. See `HeroCollageGlyph`. */
                <span className="hx-tile-pi">π</span>
              )}
            </span>
            <span className="hx-tile-label">{tile.label}</span>
          </div>
        ))}
      </div>

      {/*
        The sign-off, on the bare background below the photographs rather than
        across one: the people are the subject here, and a script face lying over
        a face reads as a watermark rather than as a signature.
      */}
      <p className="hx-signoff">
        {HERO_COLLAGE_SIGNOFF.map((line) => (
          <span key={line} className="hx-signoff-line">
            {line}
          </span>
        ))}
        {/* The orange stroke under it, the underline the logo's mark uses. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 14"
          preserveAspectRatio="none"
          className="hx-signoff-rule"
        >
          <path
            d="M2 9C48 3 152 3 198 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </p>
    </div>
  )
}