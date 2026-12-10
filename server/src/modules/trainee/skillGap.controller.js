import multer from 'multer';
import { COURSE_STATUS } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { env } from '../../config/environment.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.doc', '.docx']);

const KNOWN_SKILLS = [
  'HTML',
  'CSS',
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'SQL',
  'PostgreSQL',
  'Python',
  'FastAPI',
  'LLM',
  'Agentic AI',
  'Generative AI',
  'RAG',
  'Docker',
  'Kubernetes',
  'AWS',
  'Cloud',
  'Git',
  'REST API',
  'Tailwind CSS',
  'Data Analysis',
  'Machine Learning',
];

const ROLE_SKILL_TARGETS = {
  'Full-Stack': ['JavaScript', 'React', 'Node.js', 'MongoDB', 'SQL', 'REST API'],
  'AI / Agentic AI': ['Python', 'LLM', 'Agentic AI', 'Generative AI', 'FastAPI', 'RAG'],
  Backend: ['Node.js', 'Python', 'SQL', 'MongoDB', 'REST API', 'Docker'],
  Cloud: ['AWS', 'Cloud', 'Docker', 'Kubernetes', 'Linux'],
  'Data & Analytics': ['Python', 'SQL', 'Data Analysis', 'Machine Learning'],
};

const resumeUploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_BYTES },
});

export function handleResumeUpload(req, res, next) {
  resumeUploader.single('resume')(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest('Resume file must be 5 MB or smaller.'));
    }
    if (err) return next(err);

    if (req.file) {
      const name = String(req.file.originalname || '').toLowerCase();
      const dotIdx = name.lastIndexOf('.');
      const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';
      if (!ALLOWED_MIME_TYPES.has(req.file.mimetype) && !ALLOWED_EXTENSIONS.has(ext)) {
        return next(ApiError.badRequest('Unsupported resume format. Upload PDF, DOCX, DOC, or TXT.'));
      }
      if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIME_TYPES.has(req.file.mimetype)) {
        return next(ApiError.badRequest('Unsupported resume format. Upload PDF, DOCX, DOC, or TXT.'));
      }
      // Reject explicitly disallowed extensions even if mimetype was spoofed
      if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
        return next(ApiError.badRequest('Unsupported resume format. Upload PDF, DOCX, DOC, or TXT.'));
      }
    }

    return next();
  });
}

function extractResumeText(file) {
  if (!file || !file.buffer) return '';
  const raw = file.buffer.toString('utf8');
  return raw.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 8000);
}

function deterministicSkillGapAnalysis({ resumeText, techStack, targetRole, courses }) {
  const combinedInput = `${resumeText}\n${techStack || ''}`;
  const lowerCombined = combinedInput.toLowerCase();

  const identifiedSet = new Set();
  for (const token of String(techStack || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    identifiedSet.add(token);
  }
  for (const skill of KNOWN_SKILLS) {
    if (lowerCombined.includes(skill.toLowerCase())) {
      identifiedSet.add(skill);
    }
  }

  const identifiedSkills = Array.from(identifiedSet);
  const identifiedLower = new Set(identifiedSkills.map((s) => s.toLowerCase()));

  const targetSkills = new Set(ROLE_SKILL_TARGETS[targetRole] || []);
  for (const course of courses) {
    for (const s of [...(course.skills || []), ...(course.tools || [])]) {
      if (s) targetSkills.add(String(s).trim());
    }
  }

  const skillGaps = Array.from(targetSkills).filter(
    (skill) => !identifiedLower.has(skill.toLowerCase())
  );

  const scoredCourses = courses
    .map((course) => {
      const courseTerms = [
        ...(course.skills || []),
        ...(course.tools || []),
        course.category || '',
        course.title || '',
        course.description || '',
      ]
        .join(' ')
        .toLowerCase();

      const matchedGaps = skillGaps.filter((gap) => courseTerms.includes(gap.toLowerCase()));
      const roleHit =
        targetRole && courseTerms.includes(targetRole.toLowerCase().split('/')[0].trim()) ? 2 : 0;
      const score = matchedGaps.length * 3 + roleHit + 1;

      const reason =
        matchedGaps.length > 0
          ? `Addresses skill gaps: ${matchedGaps.slice(0, 3).join(', ')}`
          : `Recommended for ${targetRole || course.category || 'your learning goals'}`;

      return {
        id: String(course._id),
        slug: course.slug || String(course._id),
        title: course.title,
        category: course.category,
        difficulty: course.difficulty,
        matchReason: reason,
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ score: _score, ...rest }) => rest);

  return {
    identifiedSkills,
    skillGaps: skillGaps.slice(0, 8),
    recommendedCourses: scoredCourses,
    source: 'matcher',
  };
}

export async function analyzeSkillGap(req, res, next) {
  try {
    const techStack = String(req.body?.techStack || '').trim();
    const targetRole = String(req.body?.targetRole || '').trim();
    const resumeText = extractResumeText(req.file);

    if (!resumeText && !techStack) {
      throw ApiError.badRequest(
        'Please upload a resume or enter your current tech stack to analyze skill gaps.'
      );
    }

    const courses = await Course.find({
      status: COURSE_STATUS.PUBLISHED,
      isSampleData: { $ne: true },
    })
      .select('title slug description category difficulty skills tools')
      .lean();

    const fallback = deterministicSkillGapAnalysis({
      resumeText,
      techStack,
      targetRole,
      courses,
    });

    if (process.env.NODE_ENV !== 'test' && env.GEMINI_API_KEY && courses.length > 0) {
      try {
        const courseCatalogSummary = courses.map((c) => ({
          id: String(c._id),
          title: c.title,
          category: c.category,
          skills: [...(c.skills || []), ...(c.tools || [])],
        }));

        const prompt = `Analyze this trainee's resume text and tech stack for target role "${targetRole || 'General'}".
Tech stack: ${techStack || 'None provided'}
Resume excerpt: ${resumeText.slice(0, 2500)}
Available Capacity Connect courses JSON: ${JSON.stringify(courseCatalogSummary)}
Return strict JSON only: {"identifiedSkills": string[], "skillGaps": string[], "recommendations": [{"id": string, "matchReason": string}]}. Only use course ids from the provided list.`;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);

        if (resp.ok) {
          const json = await resp.json();
          const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/```json|```/gi, '').trim();
          const parsed = JSON.parse(cleaned);
          const courseById = new Map(courses.map((c) => [String(c._id), c]));
          const realRecs = Array.isArray(parsed.recommendations)
            ? parsed.recommendations
                .filter((r) => courseById.has(String(r.id)))
                .slice(0, 4)
                .map((r) => {
                  const c = courseById.get(String(r.id));
                  return {
                    id: String(c._id),
                    slug: c.slug || String(c._id),
                    title: c.title,
                    category: c.category,
                    difficulty: c.difficulty,
                    matchReason: String(r.matchReason || 'Recommended for your skill gaps'),
                  };
                })
            : [];

          if (Array.isArray(parsed.identifiedSkills) && Array.isArray(parsed.skillGaps)) {
            return ApiResponse.success(res, {
              identifiedSkills: parsed.identifiedSkills.slice(0, 12),
              skillGaps: parsed.skillGaps.slice(0, 8),
              recommendedCourses: realRecs.length > 0 ? realRecs : fallback.recommendedCourses,
              source: 'gemini',
            });
          }
        }
      } catch {
        // Fall back to deterministic matcher
      }
    }

    return ApiResponse.success(res, fallback);
  } catch (err) {
    return next(err);
  }
}
