import { Link } from 'react-router-dom'

import { HeroCollage } from '@/components/home/HeroCollage'
import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'

import { ArrowRightIcon, CheckIcon } from './HowItWorksIcons'
import { HERO_TRUST_POINTS } from './howItWorksContent'

/**
 * The opening of /how-it-works: the promise, the two ways in, and the people the
 * promise is about.
 *
 * THE LEFT COLUMN IS THE ARGUMENT. Eyebrow, promise, one paragraph, both ways in,
 * three things that are true — and nothing else above the fold, because this
 * page's whole job is to be understood rather than used.
 *
 * THE RIGHT COLUMN IS `<HeroCollage />`, the same component the homepage hero's
 * right-hand column is built around: three photographs of a lesson on a navy
 * square, ringed by subject tiles and the brand's marks. It is the same people as
 * the homepage rather than a second set of near-identical photographs, which is
 * the reason the two heroes cannot drift apart.
 *
 * This column has held three arrangements. The first was four frames — a learner,
 * a tutor in a ring, a request-status card, each rotated a degree — which read as
 * a moodboard: several people with nothing to do with one another, and a card
 * about the matching process sitting where the eye expected a face. Reusing the
 * homepage's composition was the fix, and it is also why the page now looks like
 * the homepage on purpose rather than by accident.
 *
 * The orange dart on the rising line is the logo's own gesture, and it points
 * down the page: the hero is the top of an argument, not a poster.
 */
export function HowItWorksHero() {
  return (
    <section className="tt-hero">
      {/* The faceted field, behind everything and strongest where the eye starts. */}
      <div aria-hidden="true" className="tt-facets" />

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
        <path d="M1352 8 1326.6 28.5 1319.6 3.5Z" fill="#f5801f" />
      </svg>

      {/* The handoff to the white section below. */}
      <div aria-hidden="true" className="tt-fade" />

      {/*
        The larger bottom padding is not decoration: it reserves the room
        `.tt-fade` dissolves into, so the hand-off into the white section below
        never washes out the trust points.

        THE LEFT COLUMN IS A FIXED WIDTH, NOT A FRACTION. "Finding a tutor" has to
        sit on one line, and so does the row of two calls to action below it, so
        the copy is given the width it needs outright (`lg:w-[31rem]`) and the
        headline is sized to fit that width — neither is free to be whatever looks
        right alone, which is why this type scale is not the homepage's.

        A `fr` grid column was the obvious way to say it and was the wrong one:
        the column then inherits whatever min-content the widest unbreakable
        thing in it happens to be, which moves the headline's line break with the
        font stack. A stated width cannot. The collage takes the rest, and
        `min-w-0` is what lets it shrink inside that remainder rather than
        forcing the copy narrower.
      */}
      <Container className="relative flex flex-col items-start gap-14 pb-24 pt-14 sm:pb-32 sm:pt-16 lg:flex-row lg:items-center lg:gap-12 lg:pb-36 lg:pt-20">
        <div className="lg:w-[31rem] lg:shrink-0">
          <Reveal>
            <p className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-brand-100 backdrop-blur">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent-500" />
              How it works
            </p>
          </Reveal>

          <Reveal delay={80}>
            {/*
              Split across two lines on purpose, so the promise breaks after
              "tutor" the way the sentence reads rather than wherever the column
              happens to end. The trailing space is real: it keeps the accessible
              name "Finding a tutor is simple & fast" instead of running the two
              lines together, and it collapses at the line end.

              Each size below is the largest one at that breakpoint that still fits
              "Finding a tutor" on one line in a `0.8fr` column.
            */}
            <h1 className="mt-6 text-[2.5rem] font-bold leading-[1.05] tracking-[-0.035em] text-white sm:text-[3.2rem] lg:text-[3.4rem] xl:text-[3.7rem]">
              <span className="block">Finding a tutor{' '}</span>
              <span className="block">
                is <span className="text-brand-400">simple</span> &amp;{' '}
                <span className="text-accent-500">fast</span>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-6 text-[1.05rem] leading-relaxed text-ink-200">
              Tedor Tutors takes the guesswork out of finding expert help. Three steps and you
              are learning — no long searches, no cold emails, no wasted time.
            </p>
          </Reveal>

          <Reveal delay={240}>
            {/*
              `flex-wrap` so that on a font stack wider than this one the two
              buttons drop to a second row rather than the row overflowing, and
              `whitespace-nowrap` on the labels so that when it does, it is the
              row that breaks and never a button's own words.
            */}
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {/*
                The same pair of weights the homepage hero uses: one filled orange
                action, one outlined beside it. Two pages sharing a hero layout
                should not have to be told separately that the orange is the
                action.
              */}
              <Link
                to="/request-tutor"
                className="tt-cta tt-cta--primary group whitespace-nowrap"
              >
                Get started — it&apos;s free
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link to="/tutors" className="tt-cta tt-cta--outline whitespace-nowrap">
                Browse tutors
              </Link>
            </div>
          </Reveal>

          <Reveal delay={320}>
            <ul className="mt-9 grid gap-3.5 sm:grid-cols-1">
              {HERO_TRUST_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3 text-[0.95rem] text-ink-200">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white"
                  >
                    <CheckIcon className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={200} className="min-w-0 flex-1">
          <HeroCollage />
        </Reveal>
      </Container>
    </section>
  )
}
