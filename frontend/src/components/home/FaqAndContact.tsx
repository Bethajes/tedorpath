import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ButtonLink } from '@/components/common'
import { Container } from '@/components/layout/PageShell'
import { getJson } from '@/lib/api'

interface Faq {
  id: string
  question: string
  answer: string
}

/** The first few questions, and a way to ask one that is not there. */
export function FaqAndContact() {
  const [faqs, setFaqs] = useState<Faq[]>([])
  useEffect(() => {
    // Without them the contact half still stands on its own.
    getJson<Faq[]>('/api/content/faqs').then((rows) => Array.isArray(rows) && setFaqs(rows.slice(0, 5)), () => {})
  }, [])

  return (
    <section className="section-y" aria-labelledby="faq-heading">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          <h2 id="faq-heading" className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
            Common questions
          </h2>
          <div className="mt-6 divide-y divide-ink-200 border-y border-ink-200">
            {faqs.map((faq) => (
              <details key={faq.id} className="py-4">
                <summary className="cursor-pointer text-lg font-medium text-ink-900">{faq.question}</summary>
                <p className="mt-3 leading-relaxed text-ink-600">{faq.answer}</p>
              </details>
            ))}
          </div>
          <Link to="/faq" className="mt-5 inline-block font-medium text-brand-700 underline underline-offset-4">
            All questions
          </Link>
        </div>
        <div className="self-start rounded-2xl bg-ink-50 p-7">
          <h3 className="text-xl font-bold">Talk to us</h3>
          <p className="mt-2 leading-relaxed text-ink-600">
            Not sure which tutor to choose, or asking for a school or organization? Send us a message and a person will answer.
          </p>
          <ButtonLink to="/contact" className="mt-5">
            Contact us
          </ButtonLink>
        </div>
      </Container>
    </section>
  )
}
