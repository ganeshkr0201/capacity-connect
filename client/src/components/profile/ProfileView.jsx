import { ROLES } from '@capacity-connect/shared';
import { ProfileHero } from './ProfileHero.jsx';
import { ProfileTabBar } from './ProfileTabBar.jsx';
import { ProfileAboutSection } from './ProfileAboutSection.jsx';
import { ProfileTimelineSection } from './ProfileTimelineSection.jsx';
import { ProfileCoursesSection } from './ProfileCoursesSection.jsx';
import { ProfileReviewsSection } from './ProfileReviewsSection.jsx';
import { ProfileOfficeHoursSection } from './ProfileOfficeHoursSection.jsx';
import {
  ProfileCertificatesSection,
  ProfileLearningSection,
  ProfileTraineeSkillsSection,
} from './ProfileTraineeSections.jsx';
import { ProfileAccountSection } from './ProfileAccountSection.jsx';

function getTabsForProfile(profile, isOwner) {
  const isTrainer = profile?.role === ROLES.TRAINER;
  const isTrainee = profile?.role === ROLES.TRAINEE;

  const hasExperience = Array.isArray(profile?.experience) && profile.experience.length > 0;
  const hasEducation = Array.isArray(profile?.education) && profile.education.length > 0;
  const hasCourses = Array.isArray(profile?.courses) && profile.courses.length > 0;
  const hasReviews = (profile?.reviews?.totalCount || 0) > 0;
  const hasOfficeHours =
    Boolean(profile?.officeHours?.note) ||
    (Array.isArray(profile?.officeHours?.slots) && profile.officeHours.slots.length > 0);
  const hasLearning = Array.isArray(profile?.learning) && profile.learning.length > 0;
  const hasCompetencySkills =
    Boolean(profile?.competencySkills) &&
    ((profile.competencySkills.items?.length || 0) > 0 ||
      (profile.competencySkills.openGapsCount || 0) > 0);
  const hasCertificates =
    Array.isArray(profile?.certificates) && profile.certificates.length > 0;

  if (isTrainer) {
    return [
      { id: 'about', label: 'About', visible: true },
      { id: 'experience', label: 'Experience', visible: isOwner || hasExperience },
      { id: 'courses', label: 'Courses', visible: isOwner || hasCourses },
      { id: 'reviews', label: 'Reviews', visible: isOwner || hasReviews },
      { id: 'education', label: 'Education', visible: isOwner || hasEducation },
      { id: 'office-hours', label: 'Office hours', visible: isOwner || hasOfficeHours },
    ].filter((t) => t.visible);
  }

  if (isTrainee) {
    return [
      { id: 'about', label: 'About', visible: true },
      { id: 'learning', label: 'Learning', visible: isOwner || hasLearning },
      { id: 'skills', label: 'Skills', visible: isOwner || hasCompetencySkills },
      { id: 'certificates', label: 'Certificates', visible: isOwner || hasCertificates },
      { id: 'experience', label: 'Experience', visible: isOwner || hasExperience },
      { id: 'education', label: 'Education', visible: isOwner || hasEducation },
    ].filter((t) => t.visible);
  }

  return [
    { id: 'about', label: 'About', visible: true },
    { id: 'experience', label: 'Experience', visible: isOwner || hasExperience },
    { id: 'education', label: 'Education', visible: isOwner || hasEducation },
  ].filter((t) => t.visible);
}

export function ProfileView({
  profile,
  isOwner = false,
  onEditProfile,
  onChangePhoto,
  onEditAbout,
  onAddExperience,
  onEditExperience,
  onDeleteExperience,
  onReorderExperience,
  onAddEducation,
  onEditEducation,
  onDeleteEducation,
  onReorderEducation,
  onEditOfficeHours,
  onUpdatePrivacy,
  onLogoutAll,
}) {
  const visibleTabs = getTabsForProfile(profile, isOwner);
  const visibleIds = new Set(visibleTabs.map((t) => t.id));
  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || 'Learner';

  return (
    <div className="min-w-0 overflow-x-clip bg-[#FDFDFD] text-[#1C1F29]">
      <ProfileHero
        profile={profile}
        isOwner={isOwner}
        onEditProfile={onEditProfile}
        onChangePhoto={onChangePhoto}
      />

      <ProfileTabBar tabs={visibleTabs} />

      <div className="mx-auto max-w-[1060px] px-4 sm:px-6 lg:px-8">
        <ProfileAboutSection
          profile={profile}
          isOwner={isOwner}
          onEditAbout={onEditAbout}
        />

        {visibleIds.has('learning') && (
          <ProfileLearningSection learning={profile?.learning || []} isOwner={isOwner} />
        )}

        {visibleIds.has('skills') && (
          <ProfileTraineeSkillsSection
            competencySkills={profile?.competencySkills}
            isOwner={isOwner}
          />
        )}

        {visibleIds.has('certificates') && (
          <ProfileCertificatesSection
            certificates={profile?.certificates || []}
            learnerName={fullName}
            isOwner={isOwner}
          />
        )}

        {visibleIds.has('experience') && (
          <ProfileTimelineSection
            id="experience"
            heading="Work Experience"
            variant="experience"
            items={profile?.experience || []}
            isOwner={isOwner}
            placeholderText="Add your work experience to showcase your career timeline."
            onAdd={onAddExperience}
            onEdit={onEditExperience}
            onDelete={onDeleteExperience}
            onReorder={onReorderExperience}
          />
        )}

        {visibleIds.has('courses') && (
          <ProfileCoursesSection courses={profile?.courses || []} isOwner={isOwner} />
        )}

        {visibleIds.has('reviews') && (
          <ProfileReviewsSection reviews={profile?.reviews} isOwner={isOwner} />
        )}

        {visibleIds.has('education') && (
          <ProfileTimelineSection
            id="education"
            heading="Education"
            variant="education"
            items={profile?.education || []}
            isOwner={isOwner}
            placeholderText="Add your education history to complete your background."
            onAdd={onAddEducation}
            onEdit={onEditEducation}
            onDelete={onDeleteEducation}
            onReorder={onReorderEducation}
          />
        )}

        {visibleIds.has('office-hours') && (
          <ProfileOfficeHoursSection
            officeHours={profile?.officeHours}
            isOwner={isOwner}
            onEdit={onEditOfficeHours}
          />
        )}

        {isOwner && (
          <ProfileAccountSection
            profile={profile}
            onUpdatePrivacy={onUpdatePrivacy}
            onLogoutAll={onLogoutAll}
          />
        )}
      </div>
    </div>
  );
}
