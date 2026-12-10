import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import {
  EMPLOYMENT_TYPES,
  LANGUAGE_LEVELS,
  OFFICE_HOUR_DAYS,
  ROLES,
  educationEntrySchema,
  experienceEntrySchema,
  officeHoursSchema,
  updateProfileSchema,
} from '@capacity-connect/shared';
import { Button, Input } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ProfileModalShell } from './ProfileModalShell.jsx';

function extractZodFieldErrors(zodError) {
  const map = {};
  for (const issue of zodError.issues || []) {
    const key = issue.path.join('.');
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}

export function EditProfileModal({ open, profile, onSave, isSaving, onClose }) {
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [designation, setDesignation] = useState(profile?.designation || '');
  const [organization, setOrganization] = useState(profile?.organization || '');
  const [languages, setLanguages] = useState(
    Array.isArray(profile?.languages) ? profile.languages : []
  );
  const [showEmail, setShowEmail] = useState(Boolean(profile?.showEmail));
  const [shareProgress, setShareProgress] = useState(profile?.shareProgress !== false);
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      headline: headline.trim() || null,
      designation: designation.trim() || null,
      organization: organization.trim() || null,
      languages: languages
        .map((l) => ({ name: l.name.trim(), level: l.level }))
        .filter((l) => l.name.length > 0),
      showEmail,
      ...(profile?.role === ROLES.TRAINEE ? { shareProgress } : {}),
    };

    const parsed = updateProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave?.(parsed.data);
  };

  return (
    <ProfileModalShell
      open={open}
      title="Edit profile"
      isDirty={dirty}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="edit-first-name"
            label="First name"
            value={firstName}
            error={errors.firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edit-last-name"
            label="Last name"
            value={lastName}
            error={errors.lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              setDirty(true);
            }}
          />
        </div>

        <Input
          id="edit-headline"
          label="Headline"
          placeholder="e.g. Cloud and DevOps trainer"
          value={headline}
          error={errors.headline}
          onChange={(e) => {
            setHeadline(e.target.value);
            setDirty(true);
          }}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="edit-designation"
            label="Designation"
            value={designation}
            error={errors.designation}
            onChange={(e) => {
              setDesignation(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edit-organization"
            label="Organization"
            value={organization}
            error={errors.organization}
            onChange={(e) => {
              setOrganization(e.target.value);
              setDirty(true);
            }}
          />
        </div>

        {/* Languages */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1C1F29]">Languages</span>
            {languages.length < 10 && (
              <button
                type="button"
                onClick={() => {
                  setLanguages([...languages, { name: '', level: 'Fluent' }]);
                  setDirty(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#283987] hover:text-[#1F2D6C]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add language
              </button>
            )}
          </div>
          <div className="mt-2 space-y-2">
            {languages.map((lang, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`Language ${idx + 1}`}
                  placeholder="Language"
                  value={lang.name}
                  onChange={(e) => {
                    const next = [...languages];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setLanguages(next);
                    setDirty(true);
                  }}
                  className="flex-1 rounded-lg border border-[#E3E8F0] px-3 py-2 text-sm text-[#1C1F29] focus:border-[#283987] focus:outline-none"
                />
                <select
                  aria-label={`Proficiency ${idx + 1}`}
                  value={lang.level}
                  onChange={(e) => {
                    const next = [...languages];
                    next[idx] = { ...next[idx], level: e.target.value };
                    setLanguages(next);
                    setDirty(true);
                  }}
                  className="rounded-lg border border-[#E3E8F0] bg-white px-2.5 py-2 text-sm text-[#1C1F29] focus:border-[#283987] focus:outline-none"
                >
                  {LANGUAGE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`Remove language ${idx + 1}`}
                  onClick={() => {
                    setLanguages(languages.filter((_, i) => i !== idx));
                    setDirty(true);
                  }}
                  className="rounded p-1.5 text-[#5C6271] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Privacy toggles */}
        <div className="space-y-2.5 rounded-xl border border-[#E3E8F0] bg-[#FDFDFD] p-3.5">
          <label className="flex items-center justify-between gap-3 text-sm text-[#1C1F29]">
            <span>Show email address on profile</span>
            <input
              type="checkbox"
              checked={showEmail}
              onChange={(e) => {
                setShowEmail(e.target.checked);
                setDirty(true);
              }}
              className="h-4 w-4 accent-[#283987]"
            />
          </label>
          {profile?.role === ROLES.TRAINEE && (
            <label className="flex items-center justify-between gap-3 text-sm text-[#1C1F29]">
              <span>Share progress with my trainers</span>
              <input
                type="checkbox"
                checked={shareProgress}
                onChange={(e) => {
                  setShareProgress(e.target.checked);
                  setDirty(true);
                }}
                className="h-4 w-4 accent-[#283987]"
              />
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving}
            className="bg-[#283987] text-white hover:bg-[#1F2D6C]"
          >
            {isSaving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </form>
    </ProfileModalShell>
  );
}

export function EditAboutModal({ open, profile, onSave, isSaving, onClose }) {
  const [bio, setBio] = useState(profile?.bio || '');
  const [skills, setSkills] = useState(
    Array.isArray(profile?.skills) ? profile.skills : []
  );
  const [skillQuery, setSkillQuery] = useState('');
  const [linkedin, setLinkedin] = useState(profile?.socialLinks?.linkedin || '');
  const [github, setGithub] = useState(profile?.socialLinks?.github || '');
  const [xLink, setXLink] = useState(profile?.socialLinks?.x || '');
  const [website, setWebsite] = useState(profile?.socialLinks?.website || '');
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const { data: catalogue = [] } = useQuery({
    queryKey: QUERY_KEYS.competencies,
    queryFn: async () => {
      const res = await apiClient.get('/competencies');
      return res.data?.data?.competencies || [];
    },
    enabled: open,
  });

  const filteredCatalogue = catalogue
    .map((c) => c.name)
    .filter(
      (name) =>
        name &&
        !skills.includes(name) &&
        name.toLowerCase().includes(skillQuery.trim().toLowerCase())
    )
    .slice(0, 8);

  const addSkill = (name) => {
    const trimmed = name.trim();
    if (!trimmed || skills.includes(trimmed) || skills.length >= 15) return;
    setSkills([...skills, trimmed]);
    setSkillQuery('');
    setDirty(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      bio: bio.trim() || null,
      skills,
      socialLinks: {
        linkedin: linkedin.trim() || null,
        github: github.trim() || null,
        x: xLink.trim() || null,
        website: website.trim() || null,
      },
    };

    const parsed = updateProfileSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave?.(parsed.data);
  };

  return (
    <ProfileModalShell
      open={open}
      title="Edit About & Contact"
      isDirty={dirty}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="edit-bio" className="text-sm font-medium text-[#1C1F29]">
              About Me
            </label>
            <span className="text-xs text-[#5C6271]">{bio.length} / 2000</span>
          </div>
          <textarea
            id="edit-bio"
            rows={5}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
              setDirty(true);
            }}
            className="mt-1.5 w-full rounded-lg border border-[#E3E8F0] px-3 py-2 text-sm text-[#1C1F29] focus:border-[#283987] focus:outline-none"
          />
          {errors.bio && <p className="mt-1 text-xs text-red-600">{errors.bio}</p>}
        </div>

        {/* Skills catalogue picker */}
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="skill-search" className="text-sm font-medium text-[#1C1F29]">
              Skills ({skills.length} / 15)
            </label>
          </div>
          <div className="mt-1.5 flex gap-2">
            <input
              id="skill-search"
              type="text"
              placeholder="Search skills catalogue..."
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              className="flex-1 rounded-lg border border-[#E3E8F0] px-3 py-2 text-sm text-[#1C1F29] focus:border-[#283987] focus:outline-none"
            />
            <Button
              type="button"
              variant="secondary"
              disabled={!skillQuery.trim() || skills.length >= 15}
              onClick={() => addSkill(skillQuery)}
            >
              Add
            </Button>
          </div>
          {filteredCatalogue.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {filteredCatalogue.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => addSkill(name)}
                  className="rounded-full border border-[#E3E8F0] bg-white px-2.5 py-1 text-xs text-[#1C1F29] hover:border-[#283987] hover:bg-[#EFF2F9]"
                >
                  + {name}
                </button>
              ))}
            </div>
          )}
          {skills.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F3F2F4] px-2.5 py-1 text-xs font-medium text-[#1C1F29]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() => {
                      setSkills(skills.filter((s) => s !== skill));
                      setDirty(true);
                    }}
                    className="text-[#5C6271] hover:text-red-700"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {errors.skills && <p className="mt-1 text-xs text-red-600">{errors.skills}</p>}
        </div>

        {/* Social Links */}
        <div className="space-y-3">
          <Input
            id="edit-linkedin"
            label="LinkedIn"
            placeholder="https://linkedin.com/in/username"
            value={linkedin}
            error={errors['socialLinks.linkedin']}
            onChange={(e) => {
              setLinkedin(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edit-github"
            label="GitHub"
            placeholder="https://github.com/username"
            value={github}
            error={errors['socialLinks.github']}
            onChange={(e) => {
              setGithub(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edit-x"
            label="X"
            placeholder="https://x.com/username"
            value={xLink}
            error={errors['socialLinks.x']}
            onChange={(e) => {
              setXLink(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edit-website"
            label="Website"
            placeholder="https://example.com"
            value={website}
            error={errors['socialLinks.website']}
            onChange={(e) => {
              setWebsite(e.target.value);
              setDirty(true);
            }}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving}
            className="bg-[#283987] text-white hover:bg-[#1F2D6C]"
          >
            {isSaving ? 'Saving...' : 'Save about'}
          </Button>
        </div>
      </form>
    </ProfileModalShell>
  );
}

export function EditExperienceModal({ open, entry, onSave, isSaving, onClose }) {
  const [title, setTitle] = useState(entry?.title || '');
  const [organization, setOrganization] = useState(entry?.organization || '');
  const [employmentType, setEmploymentType] = useState(
    entry?.employmentType || EMPLOYMENT_TYPES[0]
  );
  const [location, setLocation] = useState(entry?.location || '');
  const [startMonth, setStartMonth] = useState(entry?.startMonth || 1);
  const [startYear, setStartYear] = useState(entry?.startYear || new Date().getFullYear());
  const [endMonth, setEndMonth] = useState(entry?.endMonth || 12);
  const [endYear, setEndYear] = useState(entry?.endYear || new Date().getFullYear());
  const [current, setCurrent] = useState(Boolean(entry?.current));
  const [description, setDescription] = useState(entry?.description || '');
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title: title.trim(),
      organization: organization.trim(),
      employmentType,
      location: location.trim() || null,
      startMonth: Number(startMonth),
      startYear: Number(startYear),
      endMonth: current ? null : Number(endMonth),
      endYear: current ? null : Number(endYear),
      current,
      description: description.trim() || null,
    };

    const parsed = experienceEntrySchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave?.(parsed.data, entry?.id);
  };

  return (
    <ProfileModalShell
      open={open}
      title={entry ? 'Edit work experience' : 'Add work experience'}
      isDirty={dirty}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="exp-title"
          label="Title"
          value={title}
          error={errors.title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
        />
        <Input
          id="exp-org"
          label="Organization"
          value={organization}
          error={errors.organization}
          onChange={(e) => {
            setOrganization(e.target.value);
            setDirty(true);
          }}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-type" className="block text-sm font-medium text-[#1C1F29]">
              Employment type
            </label>
            <select
              id="exp-type"
              value={employmentType}
              onChange={(e) => {
                setEmploymentType(e.target.value);
                setDirty(true);
              }}
              className="mt-1 w-full rounded-lg border border-[#E3E8F0] bg-white px-3 py-2 text-sm text-[#1C1F29]"
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <Input
            id="exp-location"
            label="Location"
            value={location}
            error={errors.location}
            onChange={(e) => {
              setLocation(e.target.value);
              setDirty(true);
            }}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-[#1C1F29]">
          <input
            type="checkbox"
            checked={current}
            onChange={(e) => {
              setCurrent(e.target.checked);
              setDirty(true);
            }}
            className="h-4 w-4 accent-[#283987]"
          />
          <span>I currently work here</span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="exp-start-month"
            label="Start month (1-12)"
            type="number"
            min={1}
            max={12}
            value={startMonth}
            error={errors.startMonth}
            onChange={(e) => {
              setStartMonth(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="exp-start-year"
            label="Start year"
            type="number"
            value={startYear}
            error={errors.startYear}
            onChange={(e) => {
              setStartYear(e.target.value);
              setDirty(true);
            }}
          />
        </div>

        {!current && (
          <div className="grid grid-cols-2 gap-3">
            <Input
              id="exp-end-month"
              label="End month (1-12)"
              type="number"
              min={1}
              max={12}
              value={endMonth}
              error={errors.endMonth}
              onChange={(e) => {
                setEndMonth(e.target.value);
                setDirty(true);
              }}
            />
            <Input
              id="exp-end-year"
              label="End year"
              type="number"
              value={endYear}
              error={errors.endYear}
              onChange={(e) => {
                setEndYear(e.target.value);
                setDirty(true);
              }}
            />
          </div>
        )}

        <div>
          <label htmlFor="exp-desc" className="block text-sm font-medium text-[#1C1F29]">
            Description (optional)
          </label>
          <textarea
            id="exp-desc"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setDirty(true);
            }}
            className="mt-1 w-full rounded-lg border border-[#E3E8F0] px-3 py-2 text-sm text-[#1C1F29]"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save experience'}
          </Button>
        </div>
      </form>
    </ProfileModalShell>
  );
}

export function EditEducationModal({ open, entry, onSave, isSaving, onClose }) {
  const [degree, setDegree] = useState(entry?.degree || '');
  const [institution, setInstitution] = useState(entry?.institution || '');
  const [fieldOfStudy, setFieldOfStudy] = useState(entry?.fieldOfStudy || '');
  const [startYear, setStartYear] = useState(entry?.startYear || 2018);
  const [endYear, setEndYear] = useState(entry?.endYear || 2022);
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      degree: degree.trim(),
      institution: institution.trim(),
      fieldOfStudy: fieldOfStudy.trim() || null,
      startYear: Number(startYear),
      endYear: endYear ? Number(endYear) : null,
    };

    const parsed = educationEntrySchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave?.(parsed.data, entry?.id);
  };

  return (
    <ProfileModalShell
      open={open}
      title={entry ? 'Edit education' : 'Add education'}
      isDirty={dirty}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="edu-degree"
          label="Degree"
          value={degree}
          error={errors.degree}
          onChange={(e) => {
            setDegree(e.target.value);
            setDirty(true);
          }}
        />
        <Input
          id="edu-institution"
          label="Institution"
          value={institution}
          error={errors.institution}
          onChange={(e) => {
            setInstitution(e.target.value);
            setDirty(true);
          }}
        />
        <Input
          id="edu-field"
          label="Field of study"
          value={fieldOfStudy}
          error={errors.fieldOfStudy}
          onChange={(e) => {
            setFieldOfStudy(e.target.value);
            setDirty(true);
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            id="edu-start"
            label="Start year"
            type="number"
            value={startYear}
            error={errors.startYear}
            onChange={(e) => {
              setStartYear(e.target.value);
              setDirty(true);
            }}
          />
          <Input
            id="edu-end"
            label="End year"
            type="number"
            value={endYear}
            error={errors.endYear}
            onChange={(e) => {
              setEndYear(e.target.value);
              setDirty(true);
            }}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save education'}
          </Button>
        </div>
      </form>
    </ProfileModalShell>
  );
}

export function EditOfficeHoursModal({ open, officeHours, onSave, isSaving, onClose }) {
  const [timezone, setTimezone] = useState(officeHours?.timezone || 'IST');
  const [note, setNote] = useState(officeHours?.note || '');
  const [slots, setSlots] = useState(
    Array.isArray(officeHours?.slots) ? officeHours.slots : []
  );
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      timezone: timezone.trim() || 'IST',
      note: note.trim() || null,
      slots,
    };
    const parsed = officeHoursSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(extractZodFieldErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave?.({ officeHours: parsed.data });
  };

  return (
    <ProfileModalShell
      open={open}
      title="Edit office hours"
      isDirty={dirty}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          id="oh-timezone"
          label="Timezone"
          value={timezone}
          error={errors.timezone}
          onChange={(e) => {
            setTimezone(e.target.value);
            setDirty(true);
          }}
        />
        <Input
          id="oh-note"
          label="Note"
          value={note}
          error={errors.note}
          onChange={(e) => {
            setNote(e.target.value);
            setDirty(true);
          }}
        />
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1C1F29]">Weekly slots</span>
            {slots.length < 14 && (
              <button
                type="button"
                onClick={() => {
                  setSlots([...slots, { day: 'Mon', startTime: '18:00', endTime: '19:00' }]);
                  setDirty(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#283987]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add slot
              </button>
            )}
          </div>
          <div className="mt-2 space-y-2">
            {slots.map((slot, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  aria-label={`Day ${idx + 1}`}
                  value={slot.day}
                  onChange={(e) => {
                    const next = [...slots];
                    next[idx] = { ...next[idx], day: e.target.value };
                    setSlots(next);
                    setDirty(true);
                  }}
                  className="rounded-lg border border-[#E3E8F0] bg-white px-2.5 py-2 text-sm"
                >
                  {OFFICE_HOUR_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  aria-label={`Start time ${idx + 1}`}
                  value={slot.startTime}
                  onChange={(e) => {
                    const next = [...slots];
                    next[idx] = { ...next[idx], startTime: e.target.value };
                    setSlots(next);
                    setDirty(true);
                  }}
                  className="rounded-lg border border-[#E3E8F0] px-2 py-2 text-sm"
                />
                <input
                  type="time"
                  aria-label={`End time ${idx + 1}`}
                  value={slot.endTime}
                  onChange={(e) => {
                    const next = [...slots];
                    next[idx] = { ...next[idx], endTime: e.target.value };
                    setSlots(next);
                    setDirty(true);
                  }}
                  className="rounded-lg border border-[#E3E8F0] px-2 py-2 text-sm"
                />
                <button
                  type="button"
                  aria-label={`Remove slot ${idx + 1}`}
                  onClick={() => {
                    setSlots(slots.filter((_, i) => i !== idx));
                    setDirty(true);
                  }}
                  className="rounded p-1.5 text-[#5C6271] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save office hours'}
          </Button>
        </div>
      </form>
    </ProfileModalShell>
  );
}
