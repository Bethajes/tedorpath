import { lazy } from 'react'

/**
 * Lazily loaded public pages.
 *
 * Each route is its own chunk so a visitor who only reads the homepage does not
 * download the request form (and its validation schema) or the other pages.
 * React Router renders `routerHydrateFallbackElement` while a chunk is in
 * flight and handles the Suspense boundary itself.
 */

/** Placeholder shown while a public page chunk loads. */
export function PageFallback() {
  return (
    <p role="status" className="p-10 text-center text-sm text-ink-500">
      Loading…
    </p>
  )
}

export const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })))

export const RequestTutorPage = lazy(() =>
  import('@/pages/RequestTutorPage').then((m) => ({ default: m.RequestTutorPage })),
)

export const AboutPage = lazy(() => import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })))

export const HowItWorksPage = lazy(() =>
  import('@/pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })),
)

const content = () => import('@/features/content/PublicPages')
export const ContactPage = lazy(() => content().then((m) => ({ default: m.ContactPage })))
export const FaqPage = lazy(() => content().then((m) => ({ default: m.FaqPage })))
export const ServicesPage = lazy(() => content().then((m) => ({ default: m.ServicesPage })))
export const SubjectsPage = lazy(() => content().then((m) => ({ default: m.SubjectsPage })))
export const ArticlesPage = lazy(() => content().then((m) => ({ default: m.ArticlesPage })))
export const ArticlePage = lazy(() => content().then((m) => ({ default: m.ArticlePage })))

export const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

// Authentication lives in features/auth (see frontend/src/features/auth), but
// the pages are loaded here so the router keeps its single lazy-loading seam.
export const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)

export const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)

export const TutorDirectoryPage = lazy(() =>
  import('@/features/tutors/TutorDirectoryPage').then((m) => ({ default: m.TutorDirectoryPage })),
)

const landing = () => import('@/features/discovery/LandingPages')
export const TutorOrCountryPage = lazy(() => landing().then((m) => ({ default: m.TutorOrCountryPage })))
export const CityPage = lazy(() => landing().then((m) => ({ default: m.CityPage })))
export const SubjectPage = lazy(() => landing().then((m) => ({ default: m.SubjectPage })))
export const OnlineTutoringPage = lazy(() => landing().then((m) => ({ default: m.OnlineTutoringPage })))

const recovery = () => import('@/features/auth/pages/RecoveryPages')
export const ForgotPasswordPage = lazy(() => recovery().then((m) => ({ default: m.ForgotPasswordPage })))
export const ResetPasswordPage = lazy(() => recovery().then((m) => ({ default: m.ResetPasswordPage })))
export const VerifyEmailPage = lazy(() => recovery().then((m) => ({ default: m.VerifyEmailPage })))

export const DashboardPage = lazy(() =>
  import('@/features/account/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
export const RequestDetailPage = lazy(() =>
  import('@/features/account/RequestDetailPage').then((m) => ({ default: m.RequestDetailPage })),
)
export const ChildrenPage = lazy(() =>
  import('@/features/account/ChildrenPage').then((m) => ({ default: m.ChildrenPage })),
)
export const NotificationsPage = lazy(() =>
  import('@/features/account/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
)
export const SettingsPage = lazy(() =>
  import('@/features/account/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
export const AssignmentsPage = lazy(() =>
  import('@/features/assignments/AssignmentsPage').then((m) => ({ default: m.AssignmentsPage })),
)
export const AssignmentDetailPage = lazy(() =>
  import('@/features/assignments/AssignmentDetailPage').then((m) => ({ default: m.AssignmentDetailPage })),
)
export const EarningsPage = lazy(() =>
  import('@/features/assignments/EarningsPage').then((m) => ({ default: m.EarningsPage })),
)

export const TutorOnboardingPage = lazy(() =>
  import('@/features/tutorOnboarding/TutorOnboardingPage').then((m) => ({ default: m.TutorOnboardingPage })),
)

export const TutorApplicationStatusPage = lazy(() =>
  import('@/features/tutorOnboarding/TutorApplicationStatusPage').then((m) => ({
    default: m.TutorApplicationStatusPage,
  })),
)

export const LearnPage = lazy(() => import('@/features/learning/LearnPage').then((m) => ({ default: m.LearnPage })))
export const LessonPage = lazy(() => import('@/features/learning/LessonPage').then((m) => ({ default: m.LessonPage })))
const practice = () => import('@/features/learning/PracticePages')
export const PracticeGamesPage = lazy(() => practice().then((m) => ({ default: m.PracticeGamesPage })))
export const ReviewPage = lazy(() => practice().then((m) => ({ default: m.ReviewPage })))
const exams = () => import('@/features/learning/ExamPages')
export const ExamsPage = lazy(() => exams().then((m) => ({ default: m.ExamsPage })))
export const ExamPage = lazy(() => exams().then((m) => ({ default: m.ExamPage })))
