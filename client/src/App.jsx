import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ROLES } from '@shared/constants/roles';
import { queryClient } from '@/lib/query-client.js';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { AuthProvider } from '@/context/AuthContext.jsx';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute.jsx';
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute.jsx';
import { PageSkeleton } from '@/components/auth/PageSkeleton.jsx';
import { Button, Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const HomePage = lazy(() =>
  import('@/pages/HomePage.jsx').then((m) => ({ default: m.HomePage }))
);
const AboutPage = lazy(() =>
  import('@/pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/ContactPage.jsx').then((m) => ({ default: m.ContactPage }))
);
const TermsPage = lazy(() =>
  import('@/pages/TermsPage.jsx').then((m) => ({ default: m.TermsPage }))
);
const PolicyPage = lazy(() =>
  import('@/pages/PolicyPage.jsx').then((m) => ({ default: m.PolicyPage }))
);
const LoginPage = lazy(() =>
  import('@/pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage.jsx').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage.jsx').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const ExploreCoursesPage = lazy(() =>
  import('@/pages/trainee/ExploreCoursesPage.jsx').then((m) => ({
    default: m.ExploreCoursesPage,
  }))
);
const OverviewPage = lazy(() =>
  import('@/pages/trainee/OverviewPage.jsx').then((m) => ({
    default: m.OverviewPage,
  }))
);
const MyCoursesPage = lazy(() =>
  import('@/pages/trainee/MyCoursesPage.jsx').then((m) => ({
    default: m.MyCoursesPage,
  }))
);
const SupportPage = lazy(() =>
  import('@/pages/trainee/SupportPage.jsx').then((m) => ({
    default: m.SupportPage,
  }))
);
const TraineeCoursePage = lazy(() =>
  import('@/pages/trainee/TraineeCoursePage.jsx').then((m) => ({
    default: m.TraineeCoursePage,
  }))
);
const TraineeLearnPage = lazy(() =>
  import('@/pages/trainee/TraineeLearnPage.jsx').then((m) => ({
    default: m.TraineeLearnPage,
  }))
);
const TraineeExamPage = lazy(() =>
  import('@/pages/trainee/TraineeExamPage.jsx').then((m) => ({
    default: m.TraineeExamPage,
  }))
);
const TraineeCertificatePage = lazy(() =>
  import('@/pages/trainee/TraineeCertificatePage.jsx').then((m) => ({
    default: m.TraineeCertificatePage,
  }))
);
const TrainerDashboardPage = lazy(() =>
  import('@/pages/TrainerDashboardPage.jsx').then((m) => ({
    default: m.TrainerDashboardPage,
  }))
);
const AdminPendingTrainersPage = lazy(() =>
  import('@/pages/AdminPendingTrainersPage.jsx').then((m) => ({
    default: m.AdminPendingTrainersPage,
  }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage.jsx').then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminCoursesPage = lazy(() =>
  import('@/pages/admin/AdminCoursesPage.jsx').then((m) => ({
    default: m.AdminCoursesPage,
  }))
);
const AdminTicketsPage = lazy(() =>
  import('@/pages/admin/AdminTicketsPage.jsx').then((m) => ({
    default: m.AdminTicketsPage,
  }))
);
const AdminBannersPage = lazy(() =>
  import('@/pages/AdminBannersPage.jsx').then((m) => ({
    default: m.AdminBannersPage,
  }))
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage.jsx').then((m) => ({ default: m.ProfilePage }))
);
const TrainerProfilePage = lazy(() =>
  import('@/pages/TrainerProfilePage.jsx').then((m) => ({
    default: m.TrainerProfilePage,
  }))
);
const TraineeProfilePage = lazy(() =>
  import('@/pages/TraineeProfilePage.jsx').then((m) => ({
    default: m.TraineeProfilePage,
  }))
);
const TrainerCoursesPage = lazy(() =>
  import('@/pages/TrainerCoursesPage.jsx').then((m) => ({
    default: m.TrainerCoursesPage,
  }))
);
const TrainerSubmissionsPage = lazy(() =>
  import('@/pages/TrainerSubmissionsPage.jsx').then((m) => ({
    default: m.TrainerSubmissionsPage,
  }))
);
const TrainerSupportPage = lazy(() =>
  import('@/pages/TrainerSupportPage.jsx').then((m) => ({
    default: m.TrainerSupportPage,
  }))
);
const CoursePlayerPage = lazy(() =>
  import('@/pages/CoursePlayerPage.jsx').then((m) => ({
    default: m.CoursePlayerPage,
  }))
);

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path={ROUTES.HOME} element={<HomePage />} />
                <Route path={ROUTES.ABOUT} element={<AboutPage />} />
                <Route path={ROUTES.CONTACT} element={<ContactPage />} />
                <Route path={ROUTES.TERMS} element={<TermsPage />} />
                <Route path={ROUTES.POLICY} element={<PolicyPage />} />
                <Route path={ROUTES.TRAINER_PUBLIC_PROFILE} element={<TrainerProfilePage />} />

                <Route element={<PublicOnlyRoute />}>
                  <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                  <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
                  <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                  <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE]} />}>
                  <Route
                    path={ROUTES.TRAINEE_DASHBOARD}
                    element={<Navigate to={ROUTES.TRAINEE_OVERVIEW} replace />}
                  />
                  <Route path={ROUTES.TRAINEE_EXPLORE} element={<ExploreCoursesPage />} />
                  <Route path={ROUTES.TRAINEE_OVERVIEW} element={<OverviewPage />} />
                  <Route path={ROUTES.TRAINEE_MY_COURSES} element={<MyCoursesPage />} />
                  <Route path={ROUTES.TRAINEE_SUPPORT} element={<SupportPage />} />
                  <Route path={ROUTES.TRAINEE_COURSE_PAGE} element={<TraineeCoursePage />} />
                  <Route path={ROUTES.TRAINEE_LEARN} element={<TraineeLearnPage />} />
                  <Route path={ROUTES.TRAINEE_COURSE_EXAM} element={<TraineeExamPage />} />
                  <Route path={ROUTES.TRAINEE_COURSE_CERTIFICATE} element={<TraineeCertificatePage />} />
                  <Route
                    path={ROUTES.TRAINEE_COURSES}
                    element={<Navigate to={ROUTES.TRAINEE_EXPLORE} replace />}
                  />
                  <Route path={ROUTES.TRAINEE_COURSE_DETAIL} element={<CoursePlayerPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINER]} />}>
                  <Route path={ROUTES.TRAINER_DASHBOARD} element={<TrainerDashboardPage />} />
                  <Route path={ROUTES.TRAINER_COURSES} element={<TrainerCoursesPage />} />
                  <Route path={ROUTES.TRAINER_SUBMISSIONS} element={<TrainerSubmissionsPage />} />
                  <Route path={ROUTES.TRAINER_SUPPORT} element={<TrainerSupportPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                  <Route path={ROUTES.ADMIN_OVERVIEW} element={<AdminOverviewPage />} />
                  <Route path={ROUTES.ADMIN_TRAINERS} element={<AdminPendingTrainersPage />} />
                  <Route path={ROUTES.ADMIN_COURSES} element={<AdminCoursesPage />} />
                  <Route path={ROUTES.ADMIN_TICKETS} element={<AdminTicketsPage />} />
                  <Route path={ROUTES.ADMIN_BANNERS} element={<AdminBannersPage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.TRAINEE, ROLES.TRAINER, ROLES.ADMIN]} />
                  }
                >
                  <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
                  <Route path={ROUTES.TRAINEE_PUBLIC_PROFILE} element={<TraineeProfilePage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '8px',
                padding: '12px 16px',
              },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-8 text-center">
      <div className="mb-4">
        <Logo variant="mark" height={44} padded />
      </div>
      <h1 className="text-6xl font-bold text-slate-300">404</h1>
      <p className="mt-4 text-lg text-ink-secondary">Page not found</p>
      <Link to={ROUTES.HOME} className="mt-6">
        <Button variant="primary">Go Home</Button>
      </Link>
    </div>
  );
}
