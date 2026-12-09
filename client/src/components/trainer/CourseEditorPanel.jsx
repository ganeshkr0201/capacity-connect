import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ClipboardList,
  FilePlus2,
  ListChecks,
  Plus,
  Radio,
  Trash2,
  Video,
} from 'lucide-react';
import {
  COURSE_STATUS,
  DIFFICULTY,
  LIVESTREAM_STATUS,
  createAssessmentSchema,
  createCourseSchema,
  recordedLectureSchema,
  updateCourseSchema,
} from '@capacity-connect/shared';
import { SegmentedTabs } from '@/components/trainee/SegmentedTabs.jsx';
import { LectureCommentsPanel } from '@/components/live/LectureCommentsPanel.jsx';
import { LiveChatPanel } from '@/components/live/LiveChatPanel.jsx';
import { Badge, Button, Input } from '@/components/ui';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { apiClient } from '@/lib/api-client.js';

function createEmptyQuestion() {
  return {
    prompt: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
  };
}

function normalizePhasesFromCourse(course) {
  if (Array.isArray(course?.phases) && course.phases.length > 0) {
    return course.phases.map((ph, pIdx) => ({
      id: ph.id || `ph-${pIdx + 1}`,
      title: ph.title || `Phase ${pIdx + 1}`,
      modules: Array.isArray(ph.modules)
        ? ph.modules.map((m, mIdx) => ({
            id: m.id || `m-${mIdx + 1}`,
            title: m.title || `Module ${String(mIdx + 1).padStart(2, '0')}`,
            subtitle: m.subtitle || 'Recordings, Assignments',
            lectures: Array.isArray(m.lectures) ? m.lectures : [],
          }))
        : [],
    }));
  }
  return [
    {
      id: 'ph-1',
      title: 'Core Curriculum',
      modules: [],
    },
  ];
}

export function CourseEditorPanel({ course = null, onBack, onSaved }) {
  const queryClient = useQueryClient();
  const isNew = !course?.id;
  const [activeTab, setActiveTab] = useState('details');

  // Details state
  const [title, setTitle] = useState(course?.title || '');
  const [category, setCategory] = useState(course?.category || '');
  const [difficulty, setDifficulty] = useState(course?.difficulty || DIFFICULTY.BEGINNER);
  const [duration, setDuration] = useState(course?.duration ? String(course.duration) : '8');
  const [thumbnailUrl, setThumbnailUrl] = useState(course?.thumbnailUrl || '');
  const [description, setDescription] = useState(course?.description || '');
  const [whatYouLearnText, setWhatYouLearnText] = useState(
    Array.isArray(course?.aboutPoints)
      ? course.aboutPoints
          .map((p) => (typeof p === 'string' ? p : p?.text || p?.title || ''))
          .filter(Boolean)
          .join('\n')
      : ''
  );
  const [detailsError, setDetailsError] = useState('');

  // Modules & Lessons state
  const [phases, setPhases] = useState(() => normalizePhasesFromCourse(course));
  const [addingToModuleId, setAddingToModuleId] = useState(null);
  const [newLessonType, setNewLessonType] = useState('video');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('');
  const [newLessonDurationMin, setNewLessonDurationMin] = useState('10');
  const [newLessonAttachmentTitle, setNewLessonAttachmentTitle] = useState('');
  const [newLessonAttachmentUrl, setNewLessonAttachmentUrl] = useState('');
  const [newLessonPoints, setNewLessonPoints] = useState('50');
  const [newLessonAttempts, setNewLessonAttempts] = useState('2');
  const [newLessonDueDate, setNewLessonDueDate] = useState('');
  const [newLessonInstructions, setNewLessonInstructions] = useState('');

  // Preserved studio sub-tools (Resources, Assessments, Recorded Lectures, Livestream)
  const [activeStudioTool, setActiveStudioTool] = useState(null);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [lectureTitle, setLectureTitle] = useState('');
  const [lectureVideoUrl, setLectureVideoUrl] = useState('');
  const [lectureError, setLectureError] = useState('');
  const [lectureDuration, setLectureDuration] = useState('300');
  const [lectureDesc, setLectureDesc] = useState('');
  const [openCommentsLessonId, setOpenCommentsLessonId] = useState(null);

  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [questions, setQuestions] = useState([createEmptyQuestion()]);
  const [assessmentError, setAssessmentError] = useState('');

  const [liveTitle, setLiveTitle] = useState(course?.livestream?.title || '');
  const [liveYoutubeUrl, setLiveYoutubeUrl] = useState(course?.livestream?.youtubeUrl || '');
  const [liveMeetUrl, setLiveMeetUrl] = useState(course?.livestream?.meetUrl || '');
  const [liveStatus, setLiveStatus] = useState(
    course?.livestream?.status || LIVESTREAM_STATUS.SCHEDULED
  );
  const [liveError, setLiveError] = useState('');

  const saveDetailsMutation = useMutation({
    mutationFn: async (payload) => {
      if (isNew) {
        const res = await apiClient.post('/courses', payload);
        return res.data?.data?.course;
      }
      const res = await apiClient.patch(`/courses/${course.id}`, payload);
      return res.data?.data?.course;
    },
    onSuccess: (saved) => {
      toast.success(isNew ? 'Course created' : 'Course details saved');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerOverview });
      onSaved?.(saved);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to save course details');
    },
  });

  const savePhasesMutation = useMutation({
    mutationFn: async (nextPhases) => {
      const res = await apiClient.patch(`/courses/${course.id}`, { phases: nextPhases });
      return res.data?.data?.course;
    },
    onSuccess: (saved) => {
      toast.success('Modules & lessons saved');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
      onSaved?.(saved);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to save modules');
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (status) => {
      const res = await apiClient.patch(`/courses/${course.id}`, { status });
      return res.data?.data?.course;
    },
    onSuccess: (saved) => {
      toast.success(`Course status updated to ${saved?.status || 'updated'}`);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publishedCoursesAll });
      onSaved?.(saved);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update course status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.delete(`/courses/${course.id}`),
    onSuccess: () => {
      toast.success('Course deleted');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerOverview });
      onBack?.();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to delete course');
    },
  });

  const addResourceMutation = useMutation({
    mutationFn: (payload) => apiClient.post(`/courses/${course.id}/resources`, payload),
    onSuccess: () => {
      toast.success('Resource attached');
      setResourceTitle('');
      setResourceUrl('');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to attach resource');
    },
  });

  const addLectureMutation = useMutation({
    mutationFn: (payload) => apiClient.post(`/courses/${course.id}/lectures`, payload),
    onSuccess: () => {
      toast.success('Recorded lecture added');
      setLectureTitle('');
      setLectureVideoUrl('');
      setLectureDesc('');
      setLectureError('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
    },
    onError: (err) => {
      const detail = err?.response?.data?.error?.details?.[0]?.message;
      const msg = detail || err?.response?.data?.error?.message || 'Unable to add lecture';
      setLectureError(msg);
      toast.error(msg);
    },
  });

  const deleteLectureMutation = useMutation({
    mutationFn: (lessonId) => apiClient.delete(`/courses/${course.id}/lectures/${lessonId}`),
    onSuccess: () => {
      toast.success('Lecture removed');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to remove lecture');
    },
  });

  const addAssessmentMutation = useMutation({
    mutationFn: (payload) => apiClient.post(`/courses/${course.id}/assessments`, payload),
    onSuccess: () => {
      toast.success('Assessment created');
      setAssessmentTitle('');
      setQuestions([createEmptyQuestion()]);
      setAssessmentError('');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to create assessment');
    },
  });

  const upsertLivestreamMutation = useMutation({
    mutationFn: (payload) => apiClient.put(`/courses/${course.id}/livestream`, payload),
    onSuccess: () => {
      toast.success('Livestream saved');
      setLiveError('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerCourses });
    },
    onError: (err) => {
      setLiveError(err?.response?.data?.error?.message || 'Unable to save livestream');
    },
  });

  const handleSaveDetails = (e) => {
    e.preventDefault();
    const aboutPoints = whatYouLearnText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      title,
      category,
      difficulty,
      duration: Number(duration) || 1,
      thumbnailUrl: thumbnailUrl.trim() || null,
      description,
      aboutPoints,
    };

    const schema = isNew ? createCourseSchema : updateCourseSchema;
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      setDetailsError(parsed.error.issues[0]?.message || 'Please check course details.');
      return;
    }
    setDetailsError('');
    saveDetailsMutation.mutate(parsed.data);
  };

  const primaryModules = phases[0]?.modules || [];

  const updateModules = (updater) => {
    setPhases((prev) => {
      const next = [...prev];
      if (!next[0]) {
        next[0] = { id: 'ph-1', title: 'Core Curriculum', modules: [] };
      }
      next[0] = { ...next[0], modules: updater(next[0].modules || []) };
      return next;
    });
  };

  const handleAddModule = () => {
    const idx = primaryModules.length + 1;
    updateModules((mods) => [
      ...mods,
      {
        id: `mod-${Date.now()}`,
        title: `Module ${String(idx).padStart(2, '0')}`,
        subtitle: 'Recordings, Assignments',
        lectures: [],
      },
    ]);
  };

  const handleMoveModule = (index, delta) => {
    updateModules((mods) => {
      const target = index + delta;
      if (target < 0 || target >= mods.length) return mods;
      const copy = [...mods];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleRemoveModule = (moduleId) => {
    updateModules((mods) => mods.filter((m) => m.id !== moduleId));
  };

  const handleAddLessonToModule = (moduleId) => {
    if (!newLessonTitle.trim()) {
      toast.error('Enter a lesson title');
      return;
    }
    const lesson =
      newLessonType === 'assignment'
        ? {
            id: `asg-${Date.now()}`,
            title: newLessonTitle.trim(),
            type: 'assignment',
            maxPoints: Number(newLessonPoints) || 50,
            maxAttempts: Number(newLessonAttempts) || 2,
            dueDate: newLessonDueDate.trim() || null,
            instructions: newLessonInstructions.trim() || null,
          }
        : {
            id: `lec-${Date.now()}`,
            title: newLessonTitle.trim(),
            type: 'video',
            videoUrl: newLessonVideoUrl.trim() || null,
            durationSeconds: (Number(newLessonDurationMin) || 10) * 60,
            attachments:
              newLessonAttachmentTitle.trim() && newLessonAttachmentUrl.trim()
                ? [
                    {
                      id: `att-${Date.now()}`,
                      title: newLessonAttachmentTitle.trim(),
                      url: newLessonAttachmentUrl.trim(),
                    },
                  ]
                : [],
          };

    updateModules((mods) =>
      mods.map((m) => (m.id === moduleId ? { ...m, lectures: [...(m.lectures || []), lesson] } : m))
    );
    setAddingToModuleId(null);
    setNewLessonTitle('');
    setNewLessonVideoUrl('');
    setNewLessonAttachmentTitle('');
    setNewLessonAttachmentUrl('');
    setNewLessonDueDate('');
    setNewLessonInstructions('');
  };

  const handleSaveAssessment = () => {
    const parsed = createAssessmentSchema.safeParse({
      title: assessmentTitle,
      passingScore: 70,
      questions,
    });
    if (!parsed.success) {
      setAssessmentError(parsed.error.issues[0]?.message || 'Complete all assessment fields.');
      return;
    }
    setAssessmentError('');
    addAssessmentMutation.mutate(parsed.data);
  };

  const isPublished = course?.status === COURSE_STATUS.PUBLISHED;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button type="button" variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to courses</span>
          </Button>
          <h2 className="text-lg font-bold text-trainee-ink">
            {isNew ? 'Create course' : course.title}
          </h2>
          {!isNew && (
            <Badge variant={isPublished ? 'active' : 'pending'}>{course.status}</Badge>
          )}
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="Course editor sections"
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: 'details', label: 'Details' },
          { value: 'modules', label: 'Modules & Lessons', disabled: isNew },
          { value: 'settings', label: 'Settings', disabled: isNew },
        ]}
      />

      {activeTab === 'details' && (
        <form
          onSubmit={handleSaveDetails}
          className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Course title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Workplace Safety Foundations"
              required
            />
            <Input
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Safety"
              required
            />
            <div>
              <label
                htmlFor="editor-difficulty"
                className="mb-1.5 block text-sm font-medium text-trainee-ink"
              >
                Difficulty
              </label>
              <select
                id="editor-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-trainee-border bg-page px-3 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
              >
                <option value={DIFFICULTY.BEGINNER}>Beginner</option>
                <option value={DIFFICULTY.INTERMEDIATE}>Intermediate</option>
                <option value={DIFFICULTY.ADVANCED}>Advanced</option>
              </select>
            </div>
            <Input
              label="Duration (hours)"
              type="number"
              min={1}
              max={1000}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>

          <Input
            label="Thumbnail URL"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="https://..."
          />

          <div>
            <label
              htmlFor="editor-description"
              className="mb-1.5 block text-sm font-medium text-trainee-ink"
            >
              Description
            </label>
            <textarea
              id="editor-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="block w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="editor-what-you-learn"
              className="mb-1.5 block text-sm font-medium text-trainee-ink"
            >
              What you&apos;ll learn (one outcome per line)
            </label>
            <textarea
              id="editor-what-you-learn"
              rows={3}
              value={whatYouLearnText}
              onChange={(e) => setWhatYouLearnText(e.target.value)}
              placeholder="Identify workplace hazards&#10;Apply lockout-tagout procedures"
              className="block w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
            />
          </div>

          {detailsError && <p className="text-xs font-medium text-red-600">{detailsError}</p>}

          <div className="flex justify-end">
            <Button type="submit" isLoading={saveDetailsMutation.isPending}>
              {isNew ? 'Create course' : 'Save details'}
            </Button>
          </div>
        </form>
      )}

      {activeTab === 'modules' && !isNew && (
        <div className="space-y-6">
          <div className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-trainee-ink">Course Modules &amp; Lessons</h3>
                <p className="text-xs text-trainee-muted">
                  Add modules, video lectures, attachments, and assignments for the course player.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={handleAddModule}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add module</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  isLoading={savePhasesMutation.isPending}
                  onClick={() => savePhasesMutation.mutate(phases)}
                >
                  Save modules
                </Button>
              </div>
            </div>

            {primaryModules.length === 0 ? (
              <p className="rounded-[8px] border border-dashed border-trainee-border p-6 text-center text-sm text-trainee-muted">
                No modules yet. Click Add module to structure your course.
              </p>
            ) : (
              <div className="space-y-4">
                {primaryModules.map((mod, mIdx) => (
                  <div
                    key={mod.id}
                    className="space-y-3 rounded-[12px] border border-trainee-border bg-page p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          aria-label={`Module ${mIdx + 1} title`}
                          value={mod.title}
                          onChange={(e) =>
                            updateModules((mods) =>
                              mods.map((m) =>
                                m.id === mod.id ? { ...m, title: e.target.value } : m
                              )
                            )
                          }
                          className="h-9 rounded-[8px] border border-trainee-border bg-white px-2.5 text-sm font-bold text-trainee-ink"
                        />
                        <input
                          type="text"
                          aria-label={`Module ${mIdx + 1} subtitle`}
                          value={mod.subtitle || ''}
                          onChange={(e) =>
                            updateModules((mods) =>
                              mods.map((m) =>
                                m.id === mod.id ? { ...m, subtitle: e.target.value } : m
                              )
                            )
                          }
                          className="h-9 rounded-[8px] border border-trainee-border bg-white px-2.5 text-xs text-trainee-muted"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Move ${mod.title} up`}
                          disabled={mIdx === 0}
                          onClick={() => handleMoveModule(mIdx, -1)}
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Move ${mod.title} down`}
                          disabled={mIdx === primaryModules.length - 1}
                          onClick={() => handleMoveModule(mIdx, 1)}
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setAddingToModuleId(addingToModuleId === mod.id ? null : mod.id)
                          }
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Add lesson</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${mod.title}`}
                          onClick={() => handleRemoveModule(mod.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {(mod.lectures || []).length > 0 && (
                      <ul className="divide-y divide-trainee-border rounded-[8px] border border-trainee-border bg-white">
                        {mod.lectures.map((lec) => (
                          <li
                            key={lec.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                          >
                            <div className="flex items-center gap-2">
                              {lec.type === 'assignment' ? (
                                <ClipboardList className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
                              ) : (
                                <Video className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
                              )}
                              <span className="font-medium text-trainee-ink">{lec.title}</span>
                              <span className="text-xs text-trainee-muted">
                                {lec.type === 'assignment'
                                  ? `${lec.maxPoints || 50} pts · ${lec.maxAttempts || 2} attempts`
                                  : `${Math.round((lec.durationSeconds || 0) / 60)} min`}
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete lesson ${lec.title}`}
                              onClick={() =>
                                updateModules((mods) =>
                                  mods.map((m) =>
                                    m.id === mod.id
                                      ? {
                                          ...m,
                                          lectures: m.lectures.filter((l) => l.id !== lec.id),
                                        }
                                      : m
                                  )
                                )
                              }
                              className="text-xs text-red-600 hover:underline"
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {addingToModuleId === mod.id && (
                      <div className="space-y-3 rounded-[8px] border border-trainee-border bg-white p-4">
                        <div className="flex flex-wrap gap-3">
                          <select
                            aria-label="Lesson type"
                            value={newLessonType}
                            onChange={(e) => setNewLessonType(e.target.value)}
                            className="h-10 rounded-[8px] border border-trainee-border bg-page px-3 text-sm"
                          >
                            <option value="video">Video lecture</option>
                            <option value="assignment">Assignment</option>
                          </select>
                          <Input
                            placeholder="Lesson title"
                            value={newLessonTitle}
                            onChange={(e) => setNewLessonTitle(e.target.value)}
                            className="flex-1"
                          />
                        </div>

                        {newLessonType === 'video' ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Input
                              label="Video URL or stream path"
                              value={newLessonVideoUrl}
                              onChange={(e) => setNewLessonVideoUrl(e.target.value)}
                              placeholder="https://..."
                            />
                            <Input
                              label="Duration (minutes)"
                              type="number"
                              min={1}
                              value={newLessonDurationMin}
                              onChange={(e) => setNewLessonDurationMin(e.target.value)}
                            />
                            <Input
                              label="Attachment title (optional)"
                              value={newLessonAttachmentTitle}
                              onChange={(e) => setNewLessonAttachmentTitle(e.target.value)}
                              placeholder="Checklist.pdf"
                            />
                            <Input
                              label="Attachment URL (optional)"
                              value={newLessonAttachmentUrl}
                              onChange={(e) => setNewLessonAttachmentUrl(e.target.value)}
                              placeholder="https://..."
                            />
                          </div>
                        ) : (
                          <div className="grid gap-3 sm:grid-cols-3">
                            <Input
                              label="Points"
                              type="number"
                              min={1}
                              value={newLessonPoints}
                              onChange={(e) => setNewLessonPoints(e.target.value)}
                            />
                            <Input
                              label="Attempts allowed"
                              type="number"
                              min={1}
                              value={newLessonAttempts}
                              onChange={(e) => setNewLessonAttempts(e.target.value)}
                            />
                            <Input
                              label="Due date"
                              value={newLessonDueDate}
                              onChange={(e) => setNewLessonDueDate(e.target.value)}
                              placeholder="25 Dec 2026"
                            />
                            <div className="sm:col-span-3">
                              <Input
                                label="Instructions"
                                value={newLessonInstructions}
                                onChange={(e) => setNewLessonInstructions(e.target.value)}
                                placeholder="Upload your completed worksheet as PDF."
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAddingToModuleId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleAddLessonToModule(mod.id)}
                          >
                            Add to module
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Preserved Studio Tools */}
          <div className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-6">
            <h3 className="text-base font-bold text-trainee-ink">Course Studio Tools</h3>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={activeStudioTool === 'lectures' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() =>
                  setActiveStudioTool(activeStudioTool === 'lectures' ? null : 'lectures')
                }
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                <span>Recorded Lectures &amp; Comments</span>
              </Button>
              <Button
                type="button"
                variant={activeStudioTool === 'resource' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() =>
                  setActiveStudioTool(activeStudioTool === 'resource' ? null : 'resource')
                }
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>Attach Resource</span>
              </Button>
              <Button
                type="button"
                variant={activeStudioTool === 'quiz' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setActiveStudioTool(activeStudioTool === 'quiz' ? null : 'quiz')}
              >
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                <span>Assessments</span>
              </Button>
              <Button
                type="button"
                variant={activeStudioTool === 'live' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setActiveStudioTool(activeStudioTool === 'live' ? null : 'live')}
              >
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>Livestream &amp; Chat</span>
              </Button>
            </div>

            {activeStudioTool === 'resource' && (
              <div className="space-y-3 border-t border-trainee-border pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Resource title"
                    value={resourceTitle}
                    onChange={(e) => setResourceTitle(e.target.value)}
                    placeholder="Safety Handbook"
                  />
                  <Input
                    label="Resource URL"
                    value={resourceUrl}
                    onChange={(e) => setResourceUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  isLoading={addResourceMutation.isPending}
                  onClick={() =>
                    addResourceMutation.mutate({
                      title: resourceTitle,
                      type: 'link',
                      url: resourceUrl,
                    })
                  }
                >
                  Save Resource
                </Button>
              </div>
            )}

            {activeStudioTool === 'lectures' && (
              <div className="space-y-4 border-t border-trainee-border pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Lecture title"
                    value={lectureTitle}
                    onChange={(e) => {
                      setLectureError('');
                      setLectureTitle(e.target.value);
                    }}
                    placeholder="Applied AI & LLM Integration"
                  />
                  <Input
                    label="Video URL (https://...)"
                    value={lectureVideoUrl}
                    onChange={(e) => {
                      setLectureError('');
                      setLectureVideoUrl(e.target.value);
                    }}
                    placeholder="https://youtu.be/..."
                  />
                  <Input
                    label="Duration (seconds)"
                    type="number"
                    value={lectureDuration}
                    onChange={(e) => setLectureDuration(e.target.value)}
                  />
                  <Input
                    label="Description (optional)"
                    value={lectureDesc}
                    onChange={(e) => setLectureDesc(e.target.value)}
                  />
                </div>
                {lectureError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {lectureError}
                  </p>
                )}
                <Button
                  type="button"
                  size="sm"
                  isLoading={addLectureMutation.isPending}
                  onClick={() => {
                    const parsed = recordedLectureSchema.safeParse({
                      title: lectureTitle,
                      videoUrl: lectureVideoUrl,
                      durationSeconds: Number(lectureDuration) || 0,
                      description: lectureDesc.trim() || null,
                    });
                    if (!parsed.success) {
                      setLectureError(
                        parsed.error.issues[0]?.message || 'Please complete all required lecture fields.'
                      );
                      return;
                    }
                    setLectureError('');
                    addLectureMutation.mutate(parsed.data);
                  }}
                >
                  Add Recorded Lecture
                </Button>

                {(course.lessons || []).length > 0 && (
                  <ul className="divide-y divide-trainee-border rounded-[8px] border border-trainee-border">
                    {course.lessons.map((lesson) => {
                      const lid = lesson._id || lesson.id;
                      return (
                        <li key={lid} className="space-y-2 p-3 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-trainee-ink">{lesson.title}</span>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setOpenCommentsLessonId(openCommentsLessonId === lid ? null : lid)
                                }
                              >
                                Comments
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteLectureMutation.mutate(lid)}
                              >
                                Remove
                              </Button>
                            </div>
                          </div>
                          {openCommentsLessonId === lid && (
                            <LectureCommentsPanel courseId={course.id} lessonId={lid} />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {activeStudioTool === 'quiz' && (
              <div className="space-y-4 border-t border-trainee-border pt-4">
                <Input
                  label="Assessment title"
                  value={assessmentTitle}
                  onChange={(e) => setAssessmentTitle(e.target.value)}
                  placeholder="Module 1 Knowledge Check"
                />
                {questions.map((q, qIndex) => (
                  <div
                    key={qIndex}
                    className="space-y-2 rounded-[8px] border border-trainee-border bg-page p-3"
                  >
                    <Input
                      label={`Question ${qIndex + 1}`}
                      value={q.prompt}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuestions((prev) =>
                          prev.map((item, idx) => (idx === qIndex ? { ...item, prompt: val } : item))
                        );
                      }}
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => (
                        <Input
                          key={oIdx}
                          label={`Option ${oIdx + 1}${q.correctOptionIndex === oIdx ? ' (Correct)' : ''}`}
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuestions((prev) =>
                              prev.map((item, idx) =>
                                idx === qIndex
                                  ? {
                                      ...item,
                                      options: item.options.map((o, i) => (i === oIdx ? val : o)),
                                    }
                                  : item
                              )
                            );
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                {assessmentError && (
                  <p className="text-xs font-medium text-red-600">{assessmentError}</p>
                )}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
                  >
                    Add Question
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    isLoading={addAssessmentMutation.isPending}
                    onClick={handleSaveAssessment}
                  >
                    Save Assessment
                  </Button>
                </div>
              </div>
            )}

            {activeStudioTool === 'live' && (
              <div className="space-y-4 border-t border-trainee-border pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Session title"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                  />
                  <Input
                    label="YouTube URL"
                    value={liveYoutubeUrl}
                    onChange={(e) => setLiveYoutubeUrl(e.target.value)}
                  />
                  <Input
                    label="Google Meet URL"
                    value={liveMeetUrl}
                    onChange={(e) => setLiveMeetUrl(e.target.value)}
                  />
                  <div>
                    <label
                      htmlFor="live-status"
                      className="mb-1.5 block text-sm font-medium text-trainee-ink"
                    >
                      Status
                    </label>
                    <select
                      id="live-status"
                      value={liveStatus}
                      onChange={(e) => setLiveStatus(e.target.value)}
                      className="h-10 w-full rounded-[8px] border border-trainee-border bg-page px-3 text-sm"
                    >
                      <option value={LIVESTREAM_STATUS.SCHEDULED}>Scheduled</option>
                      <option value={LIVESTREAM_STATUS.LIVE}>Live</option>
                      <option value={LIVESTREAM_STATUS.ENDED}>Ended</option>
                    </select>
                  </div>
                </div>
                {liveError && <p className="text-xs font-medium text-red-600">{liveError}</p>}
                <Button
                  type="button"
                  size="sm"
                  isLoading={upsertLivestreamMutation.isPending}
                  onClick={() =>
                    upsertLivestreamMutation.mutate({
                      title: liveTitle,
                      youtubeUrl: liveYoutubeUrl || undefined,
                      meetUrl: liveMeetUrl || undefined,
                      status: liveStatus,
                    })
                  }
                >
                  Save Livestream
                </Button>
                <LiveChatPanel courseId={course.id} />
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settings' && !isNew && (
        <div className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-trainee-border pb-4">
            <div>
              <h3 className="text-base font-bold text-trainee-ink">Course visibility</h3>
              <p className="text-xs text-trainee-muted">
                Published courses are visible to all trainees in Explore Courses.
              </p>
            </div>
            <Button
              type="button"
              isLoading={statusMutation.isPending}
              onClick={() =>
                statusMutation.mutate(
                  isPublished ? COURSE_STATUS.DRAFT : COURSE_STATUS.PUBLISHED
                )
              }
            >
              {isPublished ? 'Move to draft' : 'Publish course'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-trainee-ink">Archive or delete</h3>
              <p className="text-xs text-trainee-muted">
                Archive to hide from catalog or permanently delete this course.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                isLoading={statusMutation.isPending}
                onClick={() => statusMutation.mutate(COURSE_STATUS.ARCHIVED)}
              >
                Archive course
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                Delete course
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
