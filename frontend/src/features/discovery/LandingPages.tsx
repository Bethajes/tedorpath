import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { PageFallback } from '@/app/publicPages'
import { Breadcrumbs, Prose } from '@/components/common'
import { TutorProfilePage } from '@/features/tutorProfile/TutorProfilePage'
import { TutorDirectoryPage } from '@/features/tutors/TutorDirectoryPage'
import type { TutorFilters } from '@/features/tutors/tutors.types'
import { usePublicPage, type PublicPage } from '@/lib/usePublicPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

/** A directory narrowed to one place, subject or mode, with its own copy. */
function Landing({ page, fixed }: { page: PublicPage; fixed: TutorFilters }) {
  return (
    <TutorDirectoryPage
      fixed={fixed}
      heading={page.heading}
      intro={page.body ? <Prose text={page.body} /> : page.description}
      before={<Breadcrumbs items={page.breadcrumbs} />}
      after={
        page.links.length > 0 ? (
          <nav aria-label="Related pages" className="mt-12">
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {page.links.map((link) => (
                <li key={link.path}>
                  <Link to={link.path} className="font-medium text-brand-700 underline underline-offset-2">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null
      }
    />
  )
}

/** `/tutors/:id` is a country (`ethiopia`) or a person (`bethel-berihun`). */
export function TutorOrCountryPage() {
  const { id = '' } = useParams()
  const { page, loading } = usePublicPage(`/tutors/${id}`)
  const fixed = useMemo(() => ({ country: id }), [id])

  if (loading) return <PageFallback />
  if (page?.redirect) return <Navigate to={page.redirect} replace />
  if (page?.status === 404) return <NotFoundPage />
  if (page?.place) return <Landing page={page} fixed={fixed} />
  // Also when the lookup failed: the profile page has its own error and retry.
  return <TutorProfilePage />
}

export function CityPage() {
  const { country = '', city = '' } = useParams()
  const { page, loading } = usePublicPage(`/tutors/${country}/${city}`)
  const fixed = useMemo(() => ({ country, city }), [country, city])

  if (loading) return <PageFallback />
  if (!page || page.status === 404) return <NotFoundPage />
  return <Landing page={page} fixed={fixed} />
}

export function SubjectPage() {
  const { slug = '' } = useParams()
  const { page, loading } = usePublicPage(`/subjects/${slug}`)
  const fixed = useMemo(() => ({ subject: slug }), [slug])

  if (loading) return <PageFallback />
  if (!page || page.status === 404) return <NotFoundPage />
  return <Landing page={page} fixed={fixed} />
}

const ONLINE: TutorFilters = { mode: 'ONLINE' }

export function OnlineTutoringPage() {
  const { page, loading } = usePublicPage('/online-tutoring')
  if (loading) return <PageFallback />
  return (
    <TutorDirectoryPage
      fixed={ONLINE}
      heading={page?.heading ?? 'Online tutoring'}
      intro={page?.body ? <Prose text={page.body} /> : 'Learn with a tutor from wherever you are. These tutors teach online.'}
    />
  )
}
