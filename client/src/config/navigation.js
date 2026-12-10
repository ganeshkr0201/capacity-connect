import { ROLES } from '@shared/constants/roles';
import { ROUTES } from './routes.js';

export const NAV_ITEMS_BY_ROLE = {
  [ROLES.TRAINEE]: [
    {
      label: 'Explore Courses',
      to: ROUTES.TRAINEE_EXPLORE,
      icon: 'bookOpen',
    },
    {
      label: 'Overview',
      to: ROUTES.TRAINEE_OVERVIEW,
      icon: 'graduationCap',
    },
    {
      label: 'My Courses',
      to: ROUTES.TRAINEE_MY_COURSES,
      icon: 'bookOpen',
    },
    {
      label: 'Support',
      to: ROUTES.TRAINEE_SUPPORT,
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
      label: 'Profile',
      to: ROUTES.PROFILE,
      icon: 'user',
    },
  ],
  [ROLES.ADMIN]: [
    {
      label: 'Overview',
      to: ROUTES.ADMIN_OVERVIEW,
      icon: 'layoutDashboard',
    },
    {
      label: 'Trainers & Users',
      to: ROUTES.ADMIN_TRAINERS,
      icon: 'userCheck',
    },
    {
      label: 'Courses',
      to: ROUTES.ADMIN_COURSES,
      icon: 'bookOpen',
    },
    {
      label: 'Support Desk',
      to: ROUTES.ADMIN_TICKETS,
      icon: 'lifeBuoy',
    },
    {
      label: 'Homepage Banners',
      to: ROUTES.ADMIN_BANNERS,
      icon: 'image',
    },
    {
      label: 'Profile',
      to: ROUTES.PROFILE,
      icon: 'user',
    },
  ],
};
