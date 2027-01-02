import { Container } from '@/components/layout/PageShell'
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder'
import { Reveal } from '@/components/ui/Reveal'
import { SectionHeading } from '@/components/sections/SectionHeading'

import { ABOUT_IMAGES } from '@/content/aboutImages'

export function AboutStudentSuccess() {
  // Appears once there is a real story to show.
  if (ABOUT_IMAGES.studentSuccess.length === 0) return null

  return (
    <section className="section-y bg-ink-50">
      <Container>
        <SectionHeading
          id="student-success-heading"
          eyebrow="Student Success"
          lede="We measure our impact through the progress students make, the confidence they build, and the opportunities they pursue. Our goal is not simply to help students pass examinations, but to equip them with the knowledge and habits to keep progressing."
        >
          Every Student Has a Story.
        </SectionHeading>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ABOUT_IMAGES.studentSuccess.map((src, index) => (
            <Reveal
              key={src}
              delay={index * 80}
              className="flex flex-col gap-4 rounded-2xl border border-ink-200 bg-white p-5"
            >
              <ImagePlaceholder
                src={src}
                alt="Student success story image placeholder"
                label="Add a verified student success story"
                description="Add a student photograph or achievement image, grade level, achievement summary, and optional testimonial or university destination."
                aspectRatio="4 / 3"
              />
              <div className="flex flex-col gap-1.5">
                <p className="text-sm font-semibold text-ink-900">Grade level: to be added</p>
                <p className="text-sm leading-relaxed text-ink-600">
                  Achievement summary to be added once verified.
                </p>
                <p className="text-xs text-ink-500">
                  Optional testimonial and university destination to be added with permission.
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
