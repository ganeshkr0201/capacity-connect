import { ROLES } from '@shared/constants/roles';

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  PROFILE: '/profile',
  TRAINEE_DASHBOARD: '/app',
  TRAINEE_EXPLORE: '/trainee/explore',
  TRAINEE_OVERVIEW: '/trainee/overview',
  TRAINEE_MY_COURSES: '/trainee/my-courses',
  TRAINEE_SUPPORT: '/trainee/support',
  TRAINEE_COURSE_PAGE: '/trainee/courses/:slug',
  TRAINEE_LEARN: '/trainee/learn/:courseId/lessons/:lessonId',
  TRAINEE_COURSES: '/app/courses',
  TRAINEE_COURSE_DETAIL: '/app/courses/:id',
  TRAINEE_COMPETENCIES: '/app/competencies',
  TRAINER_DASHBOARD: '/trainer',
  TRAINER_COURSES: '/trainer/courses',
  TRAINER_SUBMISSIONS: '/trainer/submissions',
  TRAINER_SUPPORT: '/trainer/support',
  MANAGE_COMPETENCIES: '/manage/competencies',
  ADMIN_TRAINERS: '/admin/trainers',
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

export function getCoursePlayerRoute(courseId) {
  return `/app/courses/${courseId}`;
}

export function getTraineeCourseRoute(slug) {
  return `/trainee/courses/${slug}`;
}

export function getTraineeLearnRoute(courseId, lessonId) {
  return `/trainee/learn/${courseId}/lessons/${lessonId || 'start'}`;
}
