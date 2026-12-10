import { ROLES } from '@shared/constants/roles';
import { ROUTES } from '@/config/routes.js';

export const FEATURE_HIGHLIGHTS = [
  {
    id: 'assessments',
    title: 'Skill Assessments',
    subtitle: 'Baseline competency checks',
    iconName: 'ClipboardCheck',
    iconUrl: 'https://img.icons8.com/?size=100&id=114332&format=png&color=000000',
  },
  {
    id: 'gap-analysis',
    title: 'Gap Analysis',
    subtitle: "See exactly what's missing",
    iconName: 'Target',
    iconUrl: 'https://img.icons8.com/?size=100&id=f35ivmW8y15E&format=png&color=000000',
  },
  {
    id: 'recommendations',
    title: 'Smart Recommendations',
    subtitle: 'Courses matched to your gaps',
    iconName: 'Target',
    iconUrl: 'https://img.icons8.com/?size=100&id=FRmT4wzNtrsH&format=png&color=000000',
  },
  {
    id: 'progress-tracking',
    title: 'Progress Tracking',
    subtitle: 'Level up with every reassessment',
    iconName: 'TrendingUp',
    iconUrl: 'https://img.icons8.com/?size=100&id=FqwL2jwJCq2o&format=png&color=000000',
  },
];

export const ROLE_ENHANCEMENTS = {
  [ROLES.TRAINEE]: {
    blobBg: 'bg-blue-50 text-primary-600',
    chips: ['Assessments', 'Courses', 'Progress'],
  },
  [ROLES.TRAINER]: {
    blobBg: 'bg-amber-50 text-amber-700',
    chips: ['Create courses', 'Upload resources', 'Learner tracking'],
  },
  [ROLES.ADMIN]: {
    blobBg: 'bg-emerald-50 text-emerald-700',
    chips: ['Trainer approvals', 'Access control', 'Governance'],
  },
};

// sample data, replace with real stats
export const SKILL_CATEGORIES = [
  {
    id: 'data-analysis',
    title: 'Data Analysis',
    chips: ['Level 1', 'Level 2', 'Level 3'],
    blobBg: 'bg-rose-50 text-rose-700',
    iconName: 'BarChart3',
  },
  {
    id: 'communication',
    title: 'Communication',
    chips: ['Written', 'Verbal', 'Presentation'],
    blobBg: 'bg-amber-50 text-amber-700',
    iconName: 'MessageSquare',
  },
  {
    id: 'leadership',
    title: 'Leadership',
    chips: ['Team', 'Planning', 'Decision-making'],
    blobBg: 'bg-yellow-50 text-yellow-700',
    iconName: 'Compass',
  },
  {
    id: 'digital-skills',
    title: 'Digital Skills',
    chips: ['Tools', 'Security', 'Collaboration'],
    blobBg: 'bg-sky-50 text-sky-700',
    iconName: 'Laptop',
  },
  {
    id: 'technical-skills',
    title: 'Technical Skills',
    chips: ['Core', 'Advanced', 'Practical'],
    blobBg: 'bg-indigo-50 text-indigo-700',
    iconName: 'Cpu',
  },
  {
    id: 'professional-skills',
    title: 'Professional Skills',
    chips: ['Time', 'Teamwork', 'Ethics'],
    blobBg: 'bg-emerald-50 text-emerald-700',
    iconName: 'Briefcase',
  },
];

// sample data, replace with real stats
export const PLATFORM_STATS = [
  {
    id: 'skills-mapped',
    target: 500,
    suffix: '+',
    label: 'Skills Mapped',
    tileBg: 'bg-[#FFF3E6]',
  },
  {
    id: 'courses',
    target: 120,
    suffix: '+',
    label: 'Courses',
    tileBg: 'bg-[#FDECEF]',
  },
  {
    id: 'assessments',
    target: 1000,
    suffix: '+',
    label: 'Assessments',
    tileBg: 'bg-[#EAF8FB]',
  },
  {
    id: 'roles',
    target: 3,
    suffix: ' Roles',
    label: 'One Platform',
    tileBg: 'bg-[#F1ECFC]',
  },
];

export const LEARNING_RESOURCES = [
  {
    id: 'course-modules',
    title: 'Course Modules',
    description: 'Structured modules authored by trainers, mapped to your gaps.',
    cardBg: 'bg-[#EDF5FD]',
    imageKey: 'courseModules',
    imageAlt: 'Stacked competency course module cards',
    trainerTarget: false,
  },
  {
    id: 'resource-library',
    title: 'Resource Library',
    description: 'Documents, videos, and reading material uploaded by trainers.',
    cardBg: 'bg-[#FDF5E9]',
    imageKey: 'resourceLibrary',
    imageAlt: 'Stack of structured learning documents and guides',
    trainerTarget: true,
  },
  {
    id: 'assessments-reports',
    title: 'Assessments & Reports',
    description: 'Baseline and follow-up evaluations with measurable progress.',
    cardBg: 'bg-[#EAF9F1]',
    imageKey: 'assessmentsReports',
    imageAlt: 'Rising competency progress bar chart',
    trainerTarget: false,
  },
];

export const FOOTER_WORKSPACES = [
  { label: 'Trainee Portal', to: ROUTES.TRAINEE_OVERVIEW },
  { label: 'Trainer Studio', to: ROUTES.TRAINER_DASHBOARD },
  { label: 'Admin Console', to: ROUTES.ADMIN_TRAINERS },
];
