import { useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Flame,
  MessageCircle,
  Pencil,
  Star,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { ROLES } from '@capacity-connect/shared';
import { Button } from '@/components/ui';

const BADGE_ICONS = {
  top_rated: { icon: Star, bg: 'bg-amber-100 text-amber-700' },
  quick_reviewer: { icon: Zap, bg: 'bg-indigo-100 text-[#283987]' },
  course_creator: { icon: BookOpen, bg: 'bg-sky-100 text-sky-700' },
  day_streak: { icon: Flame, bg: 'bg-orange-100 text-orange-700' },
  gap_closed: { icon: Target, bg: 'bg-emerald-100 text-emerald-700' },
  course_finisher: { icon: CheckCircle2, bg: 'bg-emerald-100 text-emerald-700' },
  certified: { icon: Award, bg: 'bg-indigo-100 text-[#283987]' },
};

function buildDesignationLine(designation, organization) {
  if (designation && organization) return `${designation} at ${organization}`;
  return designation || organization || null;
}

function getHeroStats(role, stats = {}) {
  if (role === ROLES.TRAINER) {
    return [
      { label: 'Courses', value: stats.coursesCount },
      { label: 'Learners', value: stats.learnersCount },
      { label: 'Average rating', value: stats.averageRating },
    ].filter((s) => typeof s.value === 'number' && s.value > 0);
  }
  if (role === ROLES.TRAINEE) {
    return [
      { label: 'Courses completed', value: stats.coursesCompleted },
      { label: 'Lessons completed', value: stats.lessonsCompleted },
      { label: 'Day streak', value: stats.dayStreak },
    ].filter((s) => typeof s.value === 'number' && s.value > 0);
  }
  return [];
}

export function ProfileHero({
  profile,
  isOwner = false,
  onEditProfile,
  onChangePhoto,
}) {
  const [completenessDismissed, setCompletenessDismissed] = useState(false);

  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || 'User';
  const designationLine = buildDesignationLine(profile?.designation, profile?.organization);
  const languages = Array.isArray(profile?.languages) ? profile.languages : [];
  const badges = Array.isArray(profile?.badges) ? profile.badges : [];
  const stats = getHeroStats(profile?.role, profile?.stats);
  const completeness = profile?.completeness;
  const showCompleteness =
    isOwner &&
    !completenessDismissed &&
    completeness &&
    typeof completeness.percentage === 'number' &&
    completeness.percentage < 100;

  return (
    <section
      aria-label="Profile overview"
      className="border-b border-[#E3E8F0] bg-gradient-to-b from-[#F8F4EC] to-[#FDFDFD] px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="mx-auto max-w-[1060px]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          {/* Portrait 4:5 */}
          <div className="group relative h-[180px] w-[144px] shrink-0 overflow-hidden rounded-2xl border border-[#E3E8F0] bg-[#EFF2F9] shadow-sm sm:h-[210px] sm:w-[168px]">
            <img
              src={profile?.photoUrl || '/home/avatar-placeholder.svg'}
              alt={`${fullName} portrait`}
              className="h-full w-full object-cover"
            />
            {isOwner && (
              <button
                type="button"
                onClick={() => onChangePhoto?.()}
                className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#1C1F29]/60 text-xs font-medium text-white opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                <span>Change photo</span>
              </button>
            )}
          </div>

          {/* Identity, Meta, Actions & Stats */}
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-[#1C1F29] sm:text-3xl">
                  {fullName}
                </h1>
                {profile?.headline ? (
                  <p className="mt-1 text-base font-medium text-[#1C1F29]">{profile.headline}</p>
                ) : null}
                {designationLine ? (
                  <p className="mt-0.5 text-sm text-[#5C6271]">{designationLine}</p>
                ) : null}
              </div>

              {isOwner && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => onEditProfile?.()}
                  className="shrink-0 self-start bg-[#283987] text-white hover:bg-[#1F2D6C]"
                >
                  <Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Edit profile
                </Button>
              )}
            </div>

            {/* Languages */}
            {languages.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#5C6271]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1F29]">
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#283987]" aria-hidden="true" />
                  <span>Speaks:</span>
                </span>
                {languages.map((lang, idx) => (
                  <span
                    key={`${lang.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E3E8F0] bg-white px-2.5 py-0.5 text-xs font-medium text-[#1C1F29]"
                  >
                    <span>{lang.name}</span>
                    <span
                      className={
                        lang.level === 'Native'
                          ? 'rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700'
                          : 'text-[11px] text-[#5C6271]'
                      }
                    >
                      {lang.level}
                    </span>
                  </span>
                ))}
              </div>
            )}

            {/* Server-computed Earned Badges */}
            {badges.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-0.5">
                {badges.map((badge) => {
                  const meta = BADGE_ICONS[badge.key] || {
                    icon: Award,
                    bg: 'bg-[#EFF2F9] text-[#283987]',
                  };
                  const Icon = meta.icon;
                  return (
                    <div
                      key={badge.key}
                      className="inline-flex items-center gap-2.5 rounded-full border border-[#E3E8F0] bg-white px-3.5 py-1.5 shadow-sm"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${meta.bg}`}
                        aria-hidden="true"
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="leading-tight">
                        <div className="text-xs font-semibold text-[#1C1F29]">{badge.title}</div>
                        {badge.subtitle ? (
                          <div className="text-[10px] font-medium uppercase tracking-wider text-[#5C6271]">
                            {badge.subtitle}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Stats Grid */}
            {stats.length > 0 && (
              <dl
                className={`grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8F0] bg-white/95 p-4 shadow-xs ${
                  stats.length >= 3
                    ? 'min-[420px]:grid-cols-3'
                    : stats.length === 2
                      ? 'min-[420px]:grid-cols-2'
                      : ''
                } sm:gap-4`}
              >
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0 text-left">
                    <dt className="text-xs font-medium text-[#5C6271]">{stat.label}</dt>
                    <dd className="mt-1 text-xl font-bold tracking-tight text-[#1C1F29]">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        {/* Dismissible Completeness Card (Owner only, < 100%) */}
        {showCompleteness && (
          <div
            role="region"
            aria-label="Profile completeness"
            className="mt-6 flex flex-col gap-3 rounded-xl border border-[#E3E8F0] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#1C1F29]">
                  Profile completeness: {completeness.percentage}%
                </span>
                <span className="text-xs text-[#5C6271]">
                  {completeness.completedCount} of {completeness.totalCount} completed
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFF2F9]">
                <div
                  className="h-full rounded-full bg-[#283987] transition-all"
                  style={{ width: `${completeness.percentage}%` }}
                />
              </div>
              {completeness.missing?.length > 0 && (
                <p className="mt-2 text-xs text-[#5C6271]">
                  Next: {completeness.missing.map((m) => m.label).join(', ')}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCompletenessDismissed(true)}
              aria-label="Dismiss completeness card"
              className="self-end rounded-lg p-1.5 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#1C1F29] sm:self-center"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
