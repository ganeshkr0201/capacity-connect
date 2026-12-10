import { ROLES } from '@shared/constants/roles';

export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  CONTACT: '/contact',
  TERMS: '/terms',
  POLICY: '/policy',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  PROFILE: '/profile',
  TRAINER_PUBLIC_PROFILE: '/trainers/:id',
  TRAINEE_PUBLIC_PROFILE: '/trainees/:id',
  TRAINEE_DASHBOARD: '/app',
  TRAINEE_EXPLORE: '/trainee/explore',
  TRAINEE_OVERVIEW: '/trainee/overview',
  TRAINEE_MY_COURSES: '/trainee/my-courses',
  TRAINEE_SUPPORT: '/trainee/support',
  TRAINEE_COURSE_PAGE: '/trainee/courses/:slug',
  TRAINEE_LEARN: '/trainee/learn/:courseId/lessons/:lessonId',
  TRAINEE_COURSE_EXAM: '/trainee/courses/:courseId/exam',
  TRAINEE_COURSE_CERTIFICATE: '/trainee/courses/:courseId/certificate',
  TRAINEE_COURSES: '/app/courses',
  TRAINEE_COURSE_DETAIL: '/app/courses/:id',
  TRAINER_DASHBOARD: '/trainer',
  TRAINER_COURSES: '/trainer/courses',
  TRAINER_SUBMISSIONS: '/trainer/submissions',
  TRAINER_SUPPORT: '/trainer/support',
  ADMIN_OVERVIEW: '/admin/overview',
  ADMIN_TRAINERS: '/admin/trainers',
  ADMIN_COURSES: '/admin/courses',
  ADMIN_TICKETS: '/admin/tickets',
  ADMIN_BANNERS: '/admin/banners',
  FORBIDDEN: '/403',
};

export const ROLE_HOME_ROUTES = {
  [ROLES.TRAINEE]: ROUTES.TRAINEE_OVERVIEW,
  [ROLES.TRAINER]: ROUTES.TRAINER_DASHBOARD,
  [ROLES.ADMIN]: ROUTES.ADMIN_TRAINERS,
};

export function getRoleHomeRoute(role) {
  return ROLE_HOME_ROUTES[role] || ROUTES.HOME;
}

export function isRouteAllowedForRole(pathname, role) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return false;
  }
  if (pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER || pathname === ROUTES.FORGOT_PASSWORD || pathname === ROUTES.RESET_PASSWORD) {
    return false;
  }
  if (pathname === '/app' || pathname.startsWith('/app/') || pathname.startsWith('/trainee/')) {
    return role === ROLES.TRAINEE;
  }
  if (pathname === '/trainer' || pathname.startsWith('/trainer/')) {
    return role === ROLES.TRAINER;
  }
  if (pathname.startsWith('/admin/')) {
    return role === ROLES.ADMIN;
  }
  return Boolean(role);
}

export function getCoursePlayerRoute(courseId) {
  return `/app/courses/${courseId}`;
}

export function getTraineeCourseRoute(slug) {
  return `/trainee/courses/${slug}`;
}

export function getTraineeLearnRoute(courseId, lessonId) {
  return `/trainee/learn/${courseId}/lessons/${lessonId || 'start'}`;
}

export function getTraineeExamRoute(courseId) {
  return `/trainee/courses/${courseId}/exam`;
}

export function getTraineeCertificateRoute(courseId) {
  return `/trainee/courses/${courseId}/certificate`;
}

export function getTrainerProfileRoute(trainerId) {
  return `/trainers/${trainerId}`;
}

export function getTraineeProfileRoute(traineeId) {
  return `/trainees/${traineeId}`;
}
