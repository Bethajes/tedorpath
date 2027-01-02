import { Suspense, type ReactNode } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'

import * as Admin from '@/app/adminPages'
import * as Pages from '@/app/publicPages'
import { RootLayout } from '@/app/RootLayout'
import { RequireAuth } from '@/features/auth/RequireAuth'

/**
 * Routes.
 *
 * Every page is its own download, so a visitor on a slow connection fetches
 * only what they open. The guards are for convenience: the API checks every
 * request itself. Public paths must also be described in
 * backend/src/modules/seo/pages.js, which decides what search engines see.
 */
const page = (element: ReactNode) => <Suspense fallback={<Pages.PageFallback />}>{element}</Suspense>
const mine = (element: ReactNode) => <RequireAuth>{page(element)}</RequireAuth>
const admin = (element: ReactNode) => (
  <RequireAuth admin>
    <Suspense fallback={<Admin.AdminFallback />}>{element}</Suspense>
  </RequireAuth>
)

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    hydrateFallbackElement: <Pages.PageFallback />,
    children: [
      { path: '/', element: page(<Pages.HomePage />) },
      { path: '/about', element: page(<Pages.AboutPage />) },
      { path: '/how-it-works', element: page(<Pages.HowItWorksPage />) },
      { path: '/services', element: page(<Pages.ServicesPage />) },
      { path: '/online-tutoring', element: page(<Pages.OnlineTutoringPage />) },
      { path: '/subjects', element: page(<Pages.SubjectsPage />) },
      { path: '/subjects/:slug', element: page(<Pages.SubjectPage />) },
      { path: '/faq', element: page(<Pages.FaqPage />) },
      { path: '/contact', element: page(<Pages.ContactPage />) },
      { path: '/articles', element: page(<Pages.ArticlesPage />) },
      { path: '/articles/:slug', element: page(<Pages.ArticlePage />) },
      { path: '/request-tutor', element: page(<Pages.RequestTutorPage />) },

      { path: '/learn', element: page(<Pages.LearnPage />) },
      { path: '/learn/practice', element: page(<Pages.PracticeGamesPage />) },
      { path: '/learn/review', element: page(<Pages.ReviewPage />) },
      { path: '/learn/:slug', element: page(<Pages.LessonPage />) },
      { path: '/exams', element: page(<Pages.ExamsPage />) },
      { path: '/exams/:slug', element: page(<Pages.ExamPage />) },

      { path: '/tutors', element: page(<Pages.TutorDirectoryPage />) },
      { path: '/tutors/:id', element: page(<Pages.TutorOrCountryPage />) },
      { path: '/tutors/:country/:city', element: page(<Pages.CityPage />) },

      { path: '/login', element: page(<Pages.LoginPage />) },
      { path: '/register', element: page(<Pages.RegisterPage />) },
      { path: '/forgot-password', element: page(<Pages.ForgotPasswordPage />) },
      { path: '/reset-password', element: page(<Pages.ResetPasswordPage />) },
      { path: '/verify-email', element: page(<Pages.VerifyEmailPage />) },

      { path: '/dashboard', element: mine(<Pages.DashboardPage />) },
      { path: '/dashboard/children', element: mine(<Pages.ChildrenPage />) },
      { path: '/dashboard/requests/:id', element: mine(<Pages.RequestDetailPage />) },
      { path: '/notifications', element: mine(<Pages.NotificationsPage />) },
      { path: '/account', element: mine(<Pages.SettingsPage />) },

      // Public: an introduction for visitors, the application once signed in.
      { path: '/become-a-tutor', element: page(<Pages.TutorOnboardingPage />) },
      { path: '/tutor/application-status', element: page(<Pages.TutorApplicationStatusPage />) },
      { path: '/tutor/assignments', element: mine(<Pages.AssignmentsPage />) },
      { path: '/tutor/assignments/:id', element: mine(<Pages.AssignmentDetailPage />) },
      { path: '/tutor/earnings', element: mine(<Pages.EarningsPage />) },

      { path: '/admin/login', element: <Navigate to="/login" replace state={{ from: '/admin' }} /> },
      { path: '/admin', element: admin(<Admin.AdminDashboardPage />) },
      { path: '/admin/analytics', element: admin(<Admin.AdminAnalyticsPage />) },
      { path: '/admin/matching', element: admin(<Admin.AdminMatchingPage />) },
      { path: '/admin/site-stats', element: admin(<Admin.AdminSiteStatsPage />) },
      { path: '/admin/requests', element: admin(<Admin.AdminRequestsPage />) },
      { path: '/admin/requests/:id', element: admin(<Admin.AdminRequestDetailPage />) },
      { path: '/admin/tutors', element: admin(<Admin.AdminTutorsPage />) },
      { path: '/admin/tutors/:id', element: admin(<Admin.AdminTutorReviewPage />) },
      { path: '/admin/users', element: admin(<Admin.AdminUsersPage />) },
      { path: '/admin/finance', element: admin(<Admin.AdminFinancePage />) },
      { path: '/admin/messages', element: admin(<Admin.AdminMessagesPage />) },
      { path: '/admin/content', element: admin(<Admin.AdminContentPage />) },
      { path: '/admin/audit', element: admin(<Admin.AdminAuditPage />) },

      { path: '*', element: page(<Pages.NotFoundPage />) },
    ],
  },
])
