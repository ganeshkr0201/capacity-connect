import { describe, it, expect } from 'vitest';
import {
  createCompetencySchema,
  updateTraineeCompetencySchema,
  COMPETENCY_LEVEL,
} from '../../index.js';

describe('Phase 6 Competency Zod Schemas (@capacity-connect/shared)', () => {
  it('createCompetencySchema validates competency definition and rejects unknown fields', () => {
    const valid = createCompetencySchema.safeParse({
      name: 'Hazard Identification',
      category: 'Safety',
      description: 'Ability to spot and mitigate workplace hazards.',
      targetLevel: COMPETENCY_LEVEL.ADVANCED,
    });
    expect(valid.success).toBe(true);

    const invalid = createCompetencySchema.safeParse({
      name: 'Hazard Identification',
      category: 'Safety',
      targetLevel: 99,
      extra: true,
    });
    expect(invalid.success).toBe(false);
  });

  it('updateTraineeCompetencySchema validates level 1..4 and rejects unknown fields', () => {
    expect(
      updateTraineeCompetencySchema.safeParse({
        currentLevel: COMPETENCY_LEVEL.INTERMEDIATE,
      }).success
    ).toBe(true);

    expect(
      updateTraineeCompetencySchema.safeParse({
        currentLevel: 0,
      }).success
    ).toBe(false);
  });
});
