import { describe, it, expect } from 'vitest';
import { createAssessmentSchema } from '../../schemas/assessment.schemas.js';
import { parseAssessmentCsv, parseBulkQuestionsText } from '../assessmentParser.js';

describe('Assessment CSV & Bulk Parser + 80% Pass Threshold', () => {
  it('enforces default and minimum 80% passingScore in createAssessmentSchema', () => {
    const valid = createAssessmentSchema.parse({
      title: 'Cloud Security Check',
      questions: [
        {
          prompt: 'Which protocol encrypts HTTPS traffic?',
          options: ['TLS', 'FTP', 'Telnet', 'ICMP'],
          correctOptionIndex: 0,
        },
      ],
    });
    expect(valid.passingScore).toBe(80);

    expect(() =>
      createAssessmentSchema.parse({
        title: 'Too Easy Check',
        passingScore: 70,
        questions: [
          {
            prompt: 'Which protocol encrypts HTTPS traffic?',
            options: ['TLS', 'FTP'],
            correctOptionIndex: 0,
          },
        ],
      })
    ).toThrow();
  });

  it('parses valid CSV rows including quoted commas and reports malformed rows', () => {
    const csv = [
      'question,option1,option2,option3,option4,correctOption',
      '"What is 2 + 2, in base 10?",3,4,5,6,2',
      'Which port is HTTPS?,80,443,22,25,B',
    ].join('\n');

    const { questions, errors } = parseAssessmentCsv(csv);
    expect(errors).toEqual([]);
    expect(questions).toHaveLength(2);
    expect(questions[0].prompt).toBe('What is 2 + 2, in base 10?');
    expect(questions[0].correctOptionIndex).toBe(1);
    expect(questions[1].correctOptionIndex).toBe(1);

    const bad = parseAssessmentCsv('wrong,headers\na,b');
    expect(bad.questions).toHaveLength(0);
    expect(bad.errors.length).toBeGreaterThan(0);
  });

  it('normalizes Question, Option A..D, and Correct Answer headers (case-insensitive & trimmed) and rejects empty question/option cells', () => {
    const csv = [
      ' Question , Option A , option b , OPTION C , Option D , Correct Answer ',
      'Which HTTP method is idempotent?,GET,POST,CONNECT,TRACE,Option A',
      'Which port does SSH use by default?,21,22,80,443,B',
    ].join('\n');

    const { questions, errors } = parseAssessmentCsv(csv);
    expect(errors).toEqual([]);
    expect(questions).toHaveLength(2);
    expect(questions[0]).toEqual({
      prompt: 'Which HTTP method is idempotent?',
      options: ['GET', 'POST', 'CONNECT', 'TRACE'],
      correctOptionIndex: 0,
    });
    expect(questions[1].correctOptionIndex).toBe(1);

    // Empty question or empty option cell returns clear validation errors
    const emptyCellsCsv = [
      'Question,Option A,Option B,Option C,Option D,Correct Answer',
      ',Alpha,Beta,Gamma,Delta,A',
      'Valid question text?,Alpha,,Gamma,Delta,A',
    ].join('\n');

    const emptyRes = parseAssessmentCsv(emptyCellsCsv);
    expect(emptyRes.questions).toHaveLength(0);
    expect(emptyRes.errors).toHaveLength(2);
    expect(emptyRes.errors[0]).toMatch(/row 2/i);
    expect(emptyRes.errors[1]).toMatch(/row 3/i);

    // Missing required header column returns clear validation error
    const missingHeaderRes = parseAssessmentCsv(
      'Question,Option A,Option B\nWhat is Node.js?,Runtime,Browser'
    );
    expect(missingHeaderRes.questions).toHaveLength(0);
    expect(missingHeaderRes.errors[0]).toMatch(/invalid csv headers/i);
  });

  it('parses bulk pasted MCQ blocks', () => {
    const bulk = [
      '1. Which HTTP status code means Unauthorized?',
      'A) 401',
      'B) 403',
      'C) 404',
      'D) 500',
      'Answer: A',
      '',
      '2. Which command lists Docker containers?',
      'A) docker run',
      'B) docker ps',
      'C) docker build',
      'D) docker pull',
      'Answer: B',
    ].join('\n');

    const { questions, errors } = parseBulkQuestionsText(bulk);
    expect(errors).toEqual([]);
    expect(questions).toHaveLength(2);
    expect(questions[0].correctOptionIndex).toBe(0);
    expect(questions[1].correctOptionIndex).toBe(1);
  });
});
