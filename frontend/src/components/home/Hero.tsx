
import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'

import { HeroCollage } from './HeroCollage'
import { HeroField } from './HeroField'
import { TutorSearchCard } from './TutorSearchCard'

import '../brand/surfaces.css'

/**
 * The homepage's first screen, and the surface the whole site's identity is
 * read from: deep navy, azure washes, the brand's own rising line finishing in an
 * orange dart, and the people it is all about.
 *
 * It is the same surface /how-it-works opens with — `tt-hero` and its geometry
 * are shared in `brand/surfaces.css` rather than restyled per page — so a visitor
 * who lands on either one sees the same brand rather than two pages that happen
 * to share a logo.
 *
 * COLOUR IS THE ARGUMENT HERE TOO. The headline is white with one word in the
 * orange, the search card's button is the same orange as the navbar's, and the
 * tiles ringing the photographs climb the brand ramp. That is not decoration
 * applied on top of a layout: the navy, the blue and the orange are doing the
 * work of telling a visitor, in the first second, that this is Tedor.
 *
 * The search card IS the primary call to action, not a widget sitting below one.
 * Its submit button is labelled "Find a Tutor" and it navigates to the directory
 * with the chosen filters as query parameters, which is the behaviour
 * Requirements 2.3 and 2.5 fix. Adding a second, separate "Find a Tutor" button
 * above it would have meant two routes to the same place, only one of which
 * carried the visitor's answers.
 *
 * The background is three layers deep, all of them behind the content: the
 * blueprint grid, `HeroField` (the subject matter drawn at hairline weight in the
 * air the composition leaves), and the rising brand line. None of them may
 * compete with the three things this screen is for.
 */
export function Hero() {
  return (
    <section className="tt-hero">
      <div aria-hidden="true" className="tt-facets" />

      {/*
        The subject matter, at hairline weight, in the air the composition leaves:
        nodes, a helix, a code fragment, geometry, a circuit trace. Sits with the
        grid and the brand line behind the content rather than over it, and is
        placed so that nothing crosses the headline, the photographs or the search
        card. See `HeroField.tsx`.
      */}
      <HeroField />

      {/* The rising line, finishing in the brand's orange dart. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 300"
        preserveAspectRatio="xMidYMax meet"
        className="tt-path"
      >
        <path
          className="tt-path-line"
          d="M-20 300C260 300 520 250 780 180 980 128 1130 74 1310 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {/* The handoff to the white section underneath. */}
      <div aria-hidden="true" className="tt-fade" />

      {/*
        Top padding is the hero's air; the bottom is larger on purpose — it
        reserves the room `.tt-fade` dissolves into.

        THE GRID. The collage is the wider column, at 1.15fr against the text's
        1fr, and it fills that column end to end. Three photographs with faces in
        them need more room than a paragraph does, and an earlier 1.05/0.95 split
        left the collage capped well short of its column — a band of empty navy
        beside it that read as a mistake in the layout rather than as air. The
        container is widened to 1400px for the same reason: at 1280 the faces in
        the right-hand column were being rendered at about two thirds of the size
        they are drawn at.
      */}
      <Container className="relative grid max-w-[1400px] items-center gap-14 pb-24 pt-14 sm:pb-32 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:pb-36 lg:pt-20">
        <div>
          <Reveal>
            <p className="inline-flex items-center gap-2.5 rounded-full border border-ink-700 bg-ink-900/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-200 backdrop-blur">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent-500" />
              International Tutoring Marketplace
            </p>
          </Reveal>

          <Reveal delay={80}>
            {/*
              The size is set so the headline breaks after "tutor." and not after
              "the". With the collage taking the wider column, the text column is
              about 590px at this breakpoint, and "Find the right tutor." needs
              roughly 600px at 4.1rem — so 3.9rem is the largest size that keeps
              the intended three-line break rather than a four-line one.
            */}
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-6xl lg:text-[3.9rem]">
              Find the right tutor.
              <br />
              Move toward your <span className="text-accent-500">goals.</span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300">
              Connect with carefully reviewed tutors across mathematics, science, languages,
              technology, university courses, and more — online or in person.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-9 max-w-xl">
              <TutorSearchCard />
            </div>
          </Reveal>
        </div>

        <div>
          {/*
            The right-hand composition. It carries no container of its own — no
            panel, no background, no border — so the photographs sit directly on
            the hero's gradient. See `HeroCollageFrames.css`.
          */}
          <Reveal delay={200}>
            <HeroCollage />
          </Reveal>
        </div>
      </Container>
    </section>
  )
}

