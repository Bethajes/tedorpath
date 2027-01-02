import { Container } from '@/components/layout/PageShell'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

const METRICS = [
  { value: '1,000+', label: 'Students tutored' },
  { value: 'KG–12', label: 'Grade levels supported' },
  { value: '2014 E.C.', label: 'Founded' },
  { value: 'AAU, AASTU, Hawassa University', label: 'Featured university destinations' },
]

export function AboutImpact() {
  return (
    <section className="section-y bg-white">
      <Container>
        <SectionHeading id="impact-heading" eyebrow="Our Impact">
          Our Impact in Numbers
        </SectionHeading>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((metric, index) => (
            <Reveal
              key={metric.label}
              delay={index * 80}
              className="flex flex-col gap-2 border-t border-ink-200 pt-6"
            >
              <p className="text-2xl font-bold tracking-[-0.02em] text-ink-900 sm:text-3xl">
                {metric.value}
              </p>
              <p className="text-sm font-medium text-ink-600">{metric.label}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
