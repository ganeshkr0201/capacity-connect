import ashwaniPhoto from '@/assets/about/ashwani-kumar.jpg';
import ganeshPhoto from '@/assets/about/ganesh-kumar.jpeg';
import outreach1Photo from '@/assets/about/school-outreach-1.jpeg';
import outreach2Photo from '@/assets/about/school-outreach-2.png';

export const MISSION_PILLARS = [
  {
    title: 'Practical Curriculum Design',
    description:
      'Structured modules and project-led exercises focused on real engineering workflows rather than passive video watching.',
  },
  {
    title: 'Vetted Study Materials',
    description:
      'Curated reference guides, code examples, and open learning resources aligned to each competency stage.',
  },
  {
    title: 'Strict 80%+ Assessment Standard',
    description:
      'Every credential requires completing course modules and scoring at least 80% on stage-wise and final assessments.',
  },
  {
    title: 'Verifiable Digital Certificates',
    description:
      'Tamper-evident completion credentials with unique verification codes issued only after mastery criteria are met.',
  },
];

export const FOUNDERS = [
  {
    id: 'ashwani-kumar',
    name: 'Ashwani Kumar',
    role: 'Founder',
    initials: 'AK',
    src: ashwaniPhoto,
    alt: 'Ashwani Kumar, Founder of Capacity Connect',
    bio: 'Leads platform architecture and hands-on full-stack engineering at Capacity Connect, focused on student empowerment and building measurable, competency-driven learning systems.',
  },
  {
    id: 'ganesh-kumar',
    name: 'Ganesh Kumar',
    role: 'Co-Founder',
    initials: 'GK',
    src: ganeshPhoto,
    alt: 'Ganesh Kumar, Co-Founder of Capacity Connect',
    bio: 'Guides academic operations, community outreach initiatives, and structured education delivery so learners from every background can progress with clarity.',
  },
];

export const outreachPhotos = [
  {
    id: 'outreach-1',
    src: outreach1Photo,
    alt: 'Capacity Connect community educational outreach with school children',
    caption: 'Foundational literacy and digital awareness mentoring',
  },
  {
    id: 'outreach-2',
    src: outreach2Photo,
    alt: 'Interactive learning session with young students',
    caption: 'Encouraging problem solving and curiosity from early stages',
  },
];
