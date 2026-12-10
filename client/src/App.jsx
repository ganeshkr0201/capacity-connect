import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ROLES } from '@shared/constants/roles';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { AuthProvider } from '@/context/AuthContext.jsx';
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute.jsx';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute.jsx';
import { ForbiddenPage } from '@/pages/ForbiddenPage.jsx';
import { Button, Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const HomePage = lazy(() =>
  import('@/pages/HomePage.jsx').then((m) => ({ default: m.HomePage }))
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
const TrainerDashboardPage = lazy(() =>
  import('@/pages/TrainerDashboardPage.jsx').then((m) => ({
    default: m.TrainerDashboardPage,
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
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage.jsx').then((m) => ({ default: m.ProfilePage }))
);
const TraineeDashboardPage = lazy(() =>
  import('@/pages/TraineeDashboardPage.jsx').then((m) => ({
    default: m.TraineeDashboardPage,
  }))
);
const TraineeCoursesPage = lazy(() =>
  import('@/pages/TraineeCoursesPage.jsx').then((m) => ({
    default: m.TraineeCoursesPage,
  }))
);
const TraineeCompetenciesPage = lazy(() =>
  import('@/pages/TraineeCompetenciesPage.jsx').then((m) => ({
    default: m.TraineeCompetenciesPage,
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
const CoursePlayerPage = lazy(() =>
  import('@/pages/CoursePlayerPage.jsx').then((m) => ({
    default: m.CoursePlayerPage,
  }))
);
const AdminPendingTrainersPage = lazy(() =>
  import('@/pages/AdminPendingTrainersPage.jsx').then((m) => ({
    default: m.AdminPendingTrainersPage,
  }))
);
const ManageCompetenciesPage = lazy(() =>
  import('@/pages/ManageCompetenciesPage.jsx').then((m) => ({
    default: m.ManageCompetenciesPage,
  }))
);

/**
 * Routing shell. Trainee, trainer, and admin feature pages are wired
 * into this router in later stages as they land.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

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

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense>
              <Routes>
                <Route path={ROUTES.HOME} element={<HomePage />} />

                <Route element={<PublicOnlyRoute />}>
                  <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                  <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
                  <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                  <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
                </Route>

                <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />

                <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINEE]} />}>
                  <Route path={ROUTES.TRAINEE_DASHBOARD} element={<TraineeDashboardPage />} />
                  <Route path={ROUTES.TRAINEE_COURSES} element={<TraineeCoursesPage />} />
                  <Route path={ROUTES.TRAINEE_COMPETENCIES} element={<TraineeCompetenciesPage />} />
                  <Route path={ROUTES.TRAINEE_EXPLORE} element={<ExploreCoursesPage />} />
                  <Route path={ROUTES.TRAINEE_OVERVIEW} element={<OverviewPage />} />
                  <Route path={ROUTES.TRAINEE_MY_COURSES} element={<MyCoursesPage />} />
                  <Route path={ROUTES.TRAINEE_SUPPORT} element={<SupportPage />} />
                  <Route path={ROUTES.TRAINEE_COURSE_PAGE} element={<TraineeCoursePage />} />
                  <Route path={ROUTES.TRAINEE_LEARN} element={<TraineeLearnPage />} />
                  <Route path={ROUTES.TRAINEE_COURSE_DETAIL} element={<CoursePlayerPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAINER]} />}>
                  <Route path={ROUTES.TRAINER_DASHBOARD} element={<TrainerDashboardPage />} />
                  <Route path={ROUTES.TRAINER_COURSES} element={<TrainerCoursesPage />} />
                  <Route path={ROUTES.TRAINER_SUBMISSIONS} element={<TrainerSubmissionsPage />} />
                  <Route path={ROUTES.TRAINER_SUPPORT} element={<TrainerSupportPage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.TRAINER, ROLES.ADMIN]} />
                  }
                >
                  <Route path={ROUTES.MANAGE_COMPETENCIES} element={<ManageCompetenciesPage />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                  <Route path={ROUTES.ADMIN_TRAINERS} element={<AdminPendingTrainersPage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.TRAINEE, ROLES.TRAINER, ROLES.ADMIN]} />
                  }
                >
                  <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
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
