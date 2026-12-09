import 'dotenv/config';
import mongoose from 'mongoose';
import { COURSE_STATUS, DIFFICULTY, ROLES, USER_STATUS } from '@capacity-connect/shared';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { User } from '../src/models/user.model.js';
import { Course } from '../src/models/course.model.js';
import { Category, PortalEvent, Testimonial } from '../src/models/traineePortal.models.js';
import { hashPassword } from '../src/services/password.service.js';

const SAMPLE_COURSES = [
  {
    title: 'Applied AI Systems Engineering (Sample)',
    slug: 'applied-ai-systems',
    description:
      'Sample competency course covering Python foundations, deep learning pipelines, RAG workflows, and production deployment.',
    category: 'AI & Data',
    difficulty: DIFFICULTY.INTERMEDIATE,
    duration: 16,
    badgeLabel: '#Bestseller',
    language: 'English',
    commencementDate: '15 Jan 2027',
    deliveryMode: 'Live + Recorded',
    certificationLabel: 'Co-Branded',
    enrolledCount: 240,
    tools: ['Python', 'PyTorch', 'FastAPI', 'Docker', 'PostgreSQL'],
    phases: [
      {
        id: 'phase-1',
        title: 'Foundations & Programming',
        modules: [
          {
            id: 'mod-1',
            title: 'Python & API Design',
            lectures: [
              { id: 'lec-1', title: 'Workspace & Environment Setup' },
              { id: 'lec-2', title: 'Typed Contracts & Validation' },
            ],
          },
        ],
      },
      {
        id: 'phase-2',
        title: 'ML, Deep Learning & NLP',
        modules: [
          {
            id: 'mod-2',
            title: 'Model Training & Evaluation',
            lectures: [{ id: 'lec-3', title: 'Training Loops & Metrics' }],
          },
        ],
      },
      {
        id: 'phase-3',
        title: 'Generative AI & RAG',
        modules: [
          {
            id: 'mod-3',
            title: 'Retrieval Pipelines',
            lectures: [{ id: 'lec-4', title: 'Vector Indexing Basics' }],
          },
        ],
      },
      {
        id: 'phase-4',
        title: 'Agents, Deployment & Capstone',
        modules: [
          {
            id: 'mod-4',
            title: 'Production Capstone',
            lectures: [{ id: 'lec-5', title: 'Capstone Evaluation Rubric' }],
          },
        ],
      },
    ],
    faqs: [
      {
        id: 'faq-1',
        question: 'Is this sample course data?',
        answer: 'Yes. This course is seeded as sample data for local development and review.',
      },
    ],
    isSampleData: true,
    status: COURSE_STATUS.PUBLISHED,
  },
  {
    title: 'Cloud Operations & Reliability (Sample)',
    slug: 'cloud-operations-reliability',
    description:
      'Sample competency course covering container orchestration, observability, and incident response.',
    category: 'Cloud',
    difficulty: DIFFICULTY.BEGINNER,
    duration: 12,
    language: 'English',
    deliveryMode: 'Live + Recorded',
    certificationLabel: 'Verified',
    enrolledCount: 115,
    tools: ['Linux', 'Docker', 'Nginx', 'Prometheus'],
    isSampleData: true,
    status: COURSE_STATUS.PUBLISHED,
  },
  {
    title: 'Workplace Safety & Compliance (Sample)',
    slug: 'workplace-safety-compliance',
    description:
      'Sample competency course covering PPE standards, hazard assessments, and emergency response drills.',
    category: 'Safety',
    difficulty: DIFFICULTY.BEGINNER,
    duration: 8,
    language: 'English',
    deliveryMode: 'Self-paced',
    certificationLabel: 'Verified',
    enrolledCount: 180,
    tools: ['Checklist Kit', 'Audit Log'],
    isSampleData: true,
    status: COURSE_STATUS.PUBLISHED,
  },
];

async function seed() {
  await connectDatabase();

  let trainer = await User.findOne({ role: ROLES.TRAINER });
  if (!trainer) {
    trainer = await User.create({
      email: 'sample.trainer@capacityconnect.example',
      passwordHash: await hashPassword('SampleTrainer@123'),
      firstName: 'Sample',
      lastName: 'Trainer',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
  }

  for (const cat of ['AI & Data', 'Cloud', 'Safety']) {
    await Category.updateOne(
      { slug: cat.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
      { $setOnInsert: { name: cat, slug: cat.toLowerCase().replace(/[^a-z0-9]+/g, '-') } },
      { upsert: true }
    );
  }

  for (const item of SAMPLE_COURSES) {
    await Course.updateOne(
      { slug: item.slug },
      { $setOnInsert: { ...item, trainerId: trainer._id } },
      { upsert: true }
    );
  }

  await PortalEvent.updateOne(
    { title: 'Live Competency Clinic (Sample)' },
    {
      $setOnInsert: {
        title: 'Live Competency Clinic (Sample)',
        dateLabel: '22 Dec 2026',
        timeLabel: '6:00 PM IST',
        type: 'masterclass',
        isSampleData: true,
      },
    },
    { upsert: true }
  );

  await Testimonial.updateOne(
    { name: 'Sample Alumni A' },
    {
      $setOnInsert: {
        name: 'Sample Alumni A',
        role: 'Systems Engineer',
        outcome: 'Placed at Company A',
        quote: 'Structured competency assessments helped me close real skill gaps.',
        isSampleData: true,
      },
    },
    { upsert: true }
  );

  console.log('Seeded sample trainee portal courses, categories, events, and testimonials.');
  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
