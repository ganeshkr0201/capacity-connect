import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { ROLES, USER_STATUS, COURSE_STATUS } from '@capacity-connect/shared';
import { getTestApp } from '../../../__tests__/helpers.js';
import { User } from '../../../models/user.model.js';
import { Course } from '../../../models/course.model.js';
import { Assessment } from '../../../models/assessment.model.js';
import { Enrollment } from '../../../models/enrollment.model.js';
import { SupportTicket } from '../../../models/traineePortal.models.js';
import { generateTokens } from '../../../services/token.service.js';
import * as mailService from '../../../services/mail.service.js';

describe('Public Landing Stats & Callback API', () => {
  const app = getTestApp();

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Assessment.deleteMany({}),
      Enrollment.deleteMany({}),
      SupportTicket.deleteMany({}),
    ]);
  });

  it('returns zeroed metrics and empty skillCategories when no courses exist', async () => {
    const res = await request(app).get('/api/v1/public/landing-stats').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.skillCategories).toEqual([]);
    expect(res.body.data.metrics).toEqual({
      coursesCount: 0,
      assessmentsCount: 0,
      enrolledUsersCount: 0,
      skillsCount: 0,
    });
  });

  it('resolves topic-matched Flaticon iconUrl for published skillCategories and falls back cleanly for unknown topics', async () => {
    const trainer = await User.create({
      firstName: 'Asha',
      lastName: 'Trainer',
      email: 'asha-icons@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    await Course.create([
      {
        title: 'Modern JS',
        description: 'Learn JavaScript.',
        category: 'Javascript',
        skills: ['ES6'],
        trainerId: trainer._id,
        status: COURSE_STATUS.PUBLISHED,
      },
      {
        title: 'AI Systems',
        description: 'Learn AI.',
        category: 'Artificial Intelligence',
        skills: ['LLMs'],
        trainerId: trainer._id,
        status: COURSE_STATUS.PUBLISHED,
      },
      {
        title: 'Custom Niche',
        description: 'Niche course.',
        category: 'Obscure Pottery',
        skills: ['Clay'],
        trainerId: trainer._id,
        status: COURSE_STATUS.PUBLISHED,
      },
    ]);

    const res = await request(app).get('/api/v1/public/landing-stats').expect(200);
    const categories = res.body.data.skillCategories;
    const jsCat = categories.find((c) => c.title === 'JavaScript');
    const aiCat = categories.find((c) => c.title === 'Artificial Intelligence');
    const customCat = categories.find((c) => c.title === 'Obscure Pottery');

    expect(jsCat).toBeDefined();
    expect(jsCat.iconUrl).toBe('https://cdn-icons-png.flaticon.com/512/5968/5968292.png');
    expect(aiCat).toBeDefined();
    expect(aiCat.iconUrl).toBe('https://cdn-icons-png.flaticon.com/512/8637/8637099.png');
    expect(customCat).toBeDefined();
    expect(customCat.iconUrl).toBeNull();
  });

  it('aggregates live trainer-created skillCategories and real-time counts', async () => {
    const trainer = await User.create({
      firstName: 'Kavita',
      lastName: 'Nair',
      email: 'kavita-public@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });

    const trainee1 = await User.create({
      firstName: 'Asha',
      lastName: 'Rao',
      email: 'asha-public@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const trainee2 = await User.create({
      firstName: 'Rohan',
      lastName: 'Das',
      email: 'rohan-public@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });

    const publishedCourse = await Course.create({
      title: 'Cloud Security Essentials',
      description: 'Secure cloud infrastructure.',
      category: 'Cloud Security',
      skills: ['IAM', 'Zero Trust'],
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
    });

    // Draft & sample courses should not appear in public skillCategories or coursesCount
    await Course.create({
      title: 'Draft Course',
      description: 'Not published yet.',
      category: 'Draft Cat',
      skills: ['Hidden Skill'],
      trainerId: trainer._id,
      status: COURSE_STATUS.DRAFT,
    });

    await Course.create({
      title: 'Sample Course',
      description: 'Sample data.',
      category: 'Sample Cat',
      skills: ['Sample Skill'],
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      isSampleData: true,
    });

    await Assessment.create({
      courseId: publishedCourse._id,
      trainerId: trainer._id,
      title: 'Cloud Security Final Exam',
      questions: [
        {
          prompt: 'What is IAM?',
          options: ['Identity and Access Management', 'Internet Access Mode'],
          correctOptionIndex: 0,
        },
      ],
    });

    await Enrollment.create([
      { userId: trainee1._id, courseId: publishedCourse._id },
      { userId: trainee2._id, courseId: publishedCourse._id },
    ]);

    const res = await request(app).get('/api/v1/public/landing-stats').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.skillCategories).toEqual([
      {
        id: 'cloud-security',
        title: 'Cloud Security',
        courseCount: 1,
        chips: ['IAM', 'Zero Trust'],
        iconUrl: 'https://cdn-icons-png.flaticon.com/512/2092/2092663.png',
      },
    ]);
    expect(res.body.data.metrics).toEqual({
      coursesCount: 1,
      assessmentsCount: 1,
      enrolledUsersCount: 2,
      skillsCount: 2,
    });
  });

  it('rejects unauthenticated callback & contact submissions (401) and allows authenticated users to submit callback requests', async () => {
    await request(app)
      .post('/api/v1/public/callback')
      .send({
        name: 'Ananya Verma',
        phone: '9876543210',
        email: 'ananya@example.com',
        notes: 'Interested in Online Courses',
      })
      .expect(401);

    await request(app)
      .post('/api/v1/public/contact')
      .send({
        fullName: 'Ananya Verma',
        email: 'ananya@example.com',
        phone: '9876543210',
        topic: 'General Inquiry',
        subject: 'Course details',
        message: 'Can I get more info about React courses?',
      })
      .expect(401);

    const trainee = await User.create({
      firstName: 'Ananya',
      lastName: 'Verma',
      email: 'ananya-cb@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    const token = generateTokens(trainee).accessToken;

    const invalidRes = await request(app)
      .post('/api/v1/public/callback')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '', phone: '12' })
      .expect(400);

    expect(invalidRes.body.success).toBe(false);

    const mailSpy = vi
      .spyOn(mailService, 'sendSupportNotificationEmail')
      .mockResolvedValue({ delivered: true, provider: 'resend' });

    const validRes = await request(app)
      .post('/api/v1/public/callback')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Ananya Verma',
        phone: '9876543210',
        email: 'ananya@example.com',
        notes: 'Interested in Online Courses',
      })
      .expect(201);

    expect(validRes.body.success).toBe(true);
    expect(validRes.body.data.supportEmail).toBe('support@capacityconnect.in');
    expect(validRes.body.data.supportPhone).toBe('6205106008');
    expect(mailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'callback',
        phone: '9876543210',
      })
    );
    mailSpy.mockRestore();
  });

  it('persists authenticated contact inquiries as SupportTickets, emails support@capacityconnect.in, and exposes them in Admin tickets & My Issues', async () => {
    const trainee = await User.create({
      firstName: 'Riya',
      lastName: 'Singh',
      email: 'riya@example.com',
      passwordHash: 'hashed',
      role: ROLES.TRAINEE,
      status: USER_STATUS.ACTIVE,
    });
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin-contact@example.com',
      passwordHash: 'hashed',
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });
    const traineeToken = generateTokens(trainee).accessToken;
    const adminToken = generateTokens(admin).accessToken;

    const mailSpy = vi
      .spyOn(mailService, 'sendSupportNotificationEmail')
      .mockResolvedValue({ delivered: true, provider: 'resend' });

    const createRes = await request(app)
      .post('/api/v1/public/contact')
      .set('Authorization', `Bearer ${traineeToken}`)
      .send({
        fullName: 'Riya Singh',
        email: 'riya@example.com',
        phone: '9876543210',
        topic: 'Trainee Support',
        subject: 'Certificate issue',
        message: 'Need help downloading my React certificate.',
      })
      .expect(201);

    expect(createRes.body.success).toBe(true);
    const referenceId = createRes.body.data.referenceId;
    expect(referenceId).toBeTruthy();
    expect(createRes.body.data.supportEmail).toBe('support@capacityconnect.in');

    const stored = await SupportTicket.findById(referenceId);
    expect(stored).toBeTruthy();
    expect(String(stored.userId)).toBe(String(trainee._id));
    expect(stored.requesterName).toBe('Riya Singh');
    expect(stored.requesterEmail).toBe('riya@example.com');
    expect(stored.phone).toBe('9876543210');
    expect(stored.topic).toBe('Trainee Support');
    expect(stored.source).toBe('contact');
    expect(stored.status).toBe('Open');

    expect(mailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ticket',
        ticketId: referenceId,
        subject: 'Certificate issue',
        user: expect.objectContaining({ email: 'riya@example.com' }),
      })
    );

    const myIssuesRes = await request(app)
      .get('/api/v1/trainee/tickets')
      .set('Authorization', `Bearer ${traineeToken}`)
      .expect(200);
    expect(myIssuesRes.body.data.tickets.some((t) => String(t.id || t._id) === referenceId)).toBe(
      true
    );

    const adminTicketsRes = await request(app)
      .get('/api/v1/admin/tickets')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(
      adminTicketsRes.body.data.tickets.some((t) => String(t.id || t._id) === referenceId)
    ).toBe(true);

    mailSpy.mockRestore();
  });
});
