import mongoose from 'mongoose';
import { COURSE_STATUS } from '@capacity-connect/shared';
import { Competency } from '../../models/competency.model.js';
import { TraineeCompetency } from '../../models/traineeCompetency.model.js';
import { Course } from '../../models/course.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

export async function listCompetencies(_req, res, next) {
  try {
    const competencies = await Competency.find().sort({ category: 1, name: 1 });
    return ApiResponse.success(res, { competencies });
  } catch (error) {
    next(error);
  }
}

export async function createCompetency(req, res, next) {
  try {
    const existing = await Competency.findOne({ name: req.body.name });
    if (existing) {
      throw ApiError.conflict('A competency with this name already exists');
    }

    const competency = await Competency.create({
      ...req.body,
      createdBy: req.user._id,
    });

    return ApiResponse.created(res, { competency: competency.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function updateMyCompetencyLevel(req, res, next) {
  try {
    const { competencyId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(competencyId)) {
      throw ApiError.badRequest('Invalid competency ID');
    }

    const competency = await Competency.findById(competencyId);
    if (!competency) {
      throw ApiError.notFound('Competency not found');
    }

    const record = await TraineeCompetency.findOneAndUpdate(
      { userId: req.user._id, competencyId: competency._id },
      { $set: { currentLevel: req.body.currentLevel } },
      { upsert: true, new: true, runValidators: true }
    );

    return ApiResponse.success(res, { record: record.toJSON() });
  } catch (error) {
    next(error);
  }
}

function classifyGapStatus(currentLevel, targetLevel) {
  const gap = Math.max(0, targetLevel - currentLevel);
  if (currentLevel === 0 || gap >= 2) return 'gap';
  if (gap === 1) return 'developing';
  if (targetLevel >= 4) return 'advanced';
  return 'proficient';
}

export async function getMyGapAnalysis(req, res, next) {
  try {
    const [competencies, traineeRecords, publishedCourses] = await Promise.all([
      Competency.find().sort({ category: 1, name: 1 }),
      TraineeCompetency.find({ userId: req.user._id }),
      Course.find({ status: COURSE_STATUS.PUBLISHED }).select('title category difficulty skills'),
    ]);

    const levelByCompId = new Map(
      traineeRecords.map((r) => [r.competencyId.toString(), r.currentLevel])
    );

    const items = competencies.map((comp) => {
      const compId = comp._id.toString();
      const currentLevel = levelByCompId.get(compId) || 0;
      const gap = Math.max(0, comp.targetLevel - currentLevel);
      const status = classifyGapStatus(currentLevel, comp.targetLevel);

      const compNameLower = comp.name.toLowerCase();
      const compCatLower = comp.category.toLowerCase();

      const recommendedCourses =
        gap > 0
          ? publishedCourses
              .filter((course) => {
                const skillsMatch = (course.skills || []).some(
                  (s) => s.toLowerCase() === compNameLower
                );
                const categoryMatch = course.category?.toLowerCase() === compCatLower;
                return skillsMatch || categoryMatch;
              })
              .slice(0, 3)
              .map((course) => ({
                id: course._id.toString(),
                title: course.title,
                category: course.category,
                difficulty: course.difficulty,
                reason: `Addresses a ${gap}-level gap in ${comp.name} (${comp.category})`,
              }))
          : [];

      return {
        competency: comp.toJSON(),
        currentLevel,
        targetLevel: comp.targetLevel,
        gap,
        status,
        recommendedCourses,
      };
    });

    const summary = {
      totalCompetencies: items.length,
      gapsCount: items.filter((i) => i.gap > 0).length,
      proficientCount: items.filter((i) => i.gap === 0).length,
    };

    return ApiResponse.success(res, { summary, items });
  } catch (error) {
    next(error);
  }
}
