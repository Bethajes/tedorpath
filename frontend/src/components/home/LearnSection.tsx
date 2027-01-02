import { Link } from 'react-router-dom'

import { ButtonLink } from '@/components/common'
import { Container } from '@/components/layout/PageShell'

const EXAMS: [string, string][] = [
  ['Grade 6', '/exams#grade-6'],
  ['Grade 8', '/exams#grade-8'],
  ['Grade 12', '/exams#grade-12'],
  ['SAT', '/exams/sat'],
  ['IELTS', '/exams/ielts'],
  ['TOEFL', '/exams/toefl'],
  ['Duolingo', '/exams/duolingo'],
]

/** The free part of the site: what a visitor can start using at once. */
export function LearnSection() {
  return (
    <section className="section-y bg-ink-950 text-ink-200" aria-labelledby="learn-heading">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 id="learn-heading" className="text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl">Learn English free, today</h2>
            <p className="mt-4 max-w-lg text-lg">Start from your first sentence or go straight to essays. Every lesson has a video, new words, and exercises that tell you why an answer is right.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/exams/level-test" variant="accent">Find my level</ButtonLink>
              <ButtonLink to="/learn" variant="outline">See the lessons</ButtonLink>
            </div>
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white">Practise for your exam</h3>
            <p className="mt-2">Timed papers with explained answers.</p>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {EXAMS.map(([name, to]) => (
                <li key={to}>
                  <Link to={to} className="inline-flex min-h-12 items-center rounded-lg border border-ink-600 px-5 text-lg font-semibold text-white transition-colors hover:border-accent-400 hover:text-accent-300">{name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  )
}
