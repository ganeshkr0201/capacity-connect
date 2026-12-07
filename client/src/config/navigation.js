import { ROLES } from '@shared/constants/roles';
import { ROUTES } from './routes.js';

export const NAV_ITEMS_BY_ROLE = {
  [ROLES.TRAINEE]: [
    {
      label: 'My Learning',
      to: ROUTES.TRAINEE_DASHBOARD,
      icon: 'graduationCap',
    },
    {
      label: 'Course Catalog',
      to: ROUTES.TRAINEE_COURSES,
      icon: 'bookOpen',
    },
    {
      label: 'Skill Gaps',
      to: ROUTES.TRAINEE_COMPETENCIES,
      icon: 'trendingUp',
    },
    {
      label: 'Profile',
      to: ROUTES.PROFILE,
      icon: 'user',
    },
  ],
  [ROLES.TRAINER]: [
    {
      label: 'Trainer Workspace',
      to: ROUTES.TRAINER_DASHBOARD,
      icon: 'graduationCap',
    },
    {
      label: 'Course Studio',
      to: ROUTES.TRAINER_COURSES,
      icon: 'bookOpen',
    },
    {
      label: 'Competencies',
      to: ROUTES.MANAGE_COMPETENCIES,
      icon: 'trendingUp',
    },
    {
      label: 'Profile',
      to: ROUTES.PROFILE,
      icon: 'user',
    },
  ],
  [ROLES.ADMIN]: [
    {
      label: 'Pending Trainers',
      to: ROUTES.ADMIN_TRAINERS,
      icon: 'userCheck',
    },
    {
      label: 'Competencies',
      to: ROUTES.MANAGE_COMPETENCIES,
      icon: 'trendingUp',
    },
    {
      label: 'Profile',
      to: ROUTES.PROFILE,
      icon: 'user',
    },
  ],
};
