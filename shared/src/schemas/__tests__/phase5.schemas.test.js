import { describe, it, expect } from 'vitest';
import {
  createResourceSchema,
  createAssessmentSchema,
  submitAssessmentSchema,
  RESOURCE_TYPE,
  ASSESSMENT_STATUS,
  QUESTION_SOURCE,
  COMPETENCY_LEVEL,
} from '../../index.js';

describe('Phase 5 Zod Schemas (@capacity-connect/shared)', () => {
  it('createResourceSchema validates link/document resources and rejects unknown fields', () => {
    const valid = createResourceSchema.safeParse({
      title: 'Safety Handbook PDF',
      type: RESOURCE_TYPE.DOCUMENT,
      url: 'https://example.org/handbook.pdf',
    });
    expect(valid.success).toBe(true);

    const extra = createResourceSchema.safeParse({
      title: 'Safety Handbook PDF',
      type: RESOURCE_TYPE.LINK,
      url: 'https://example.org',
      trainerId: 'forged',
    });
    expect(extra.success).toBe(false);
  });

  it('createAssessmentSchema validates questions, options, and passingScore', () => {
    const valid = createAssessmentSchema.safeParse({
      title: 'Module 1 Check',
      passingScore: 80,
      status: ASSESSMENT_STATUS.ACTIVE,
      questions: [
        {
          prompt: 'Which PPE is required in zone A?',
          options: ['Helmet', 'Sandals'],
          correctOptionIndex: 0,
          competencyTag: 'Safety Compliance',
          level: COMPETENCY_LEVEL.FOUNDATIONAL,
          weight: 1,
          source: QUESTION_SOURCE.MANUAL,
        },
      ],
    });
    expect(valid.success).toBe(true);

    const invalidScore = createAssessmentSchema.safeParse({
      title: 'Bad Score',
      passingScore: 150,
      questions: [
        {
          prompt: 'Question 1',
          options: ['A', 'B'],
          correctOptionIndex: 0,
        },
      ],
    });
    expect(invalidScore.success).toBe(false);
  });

  it('submitAssessmentSchema validates answer array and rejects extra fields', () => {
    const valid = submitAssessmentSchema.safeParse({
      answers: [{ questionId: 'q1', selectedOptionIndex: 1 }],
    });
    expect(valid.success).toBe(true);

    const invalid = submitAssessmentSchema.safeParse({
      answers: [],
      score: 100,
    });
    expect(invalid.success).toBe(false);
  });
});
