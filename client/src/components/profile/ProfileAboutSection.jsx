import { useState } from 'react';
import { Github, Globe, Linkedin, Mail, Pencil, Twitter } from 'lucide-react';

const SOCIAL_META = [
  { key: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { key: 'github', label: 'GitHub', icon: Github },
  { key: 'x', label: 'X', icon: Twitter },
  { key: 'website', label: 'Website', icon: Globe },
];

export function ProfileAboutSection({ profile, isOwner = false, onEditAbout }) {
  const [expanded, setExpanded] = useState(false);

  const bio = profile?.bio || profile?.about || '';
  const skills = Array.isArray(profile?.skills) ? profile.skills : [];
  const socialLinks = profile?.socialLinks || {};
  const activeSocials = SOCIAL_META.filter((s) => Boolean(socialLinks[s.key]));
  const showEmail = Boolean(profile?.showEmail && profile?.email);
  const isLongBio = bio.split('\n').length > 5 || bio.length > 320;

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-32 py-8 border-b border-[#E3E8F0]"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="about-heading" className="text-xl font-bold text-[#1C1F29]">
          About
        </h2>
        {isOwner && (
          <button
            type="button"
            onClick={() => onEditAbout?.()}
            aria-label="Edit About section"
            className="rounded-lg border border-[#E3E8F0] bg-white p-2 text-[#5C6271] hover:bg-[#EFF2F9] hover:text-[#283987]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: About Me */}
        <div className="lg:col-span-7">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
            About Me
          </h3>
          {bio ? (
            <div className="mt-3">
              <p
                className={`whitespace-pre-line text-sm leading-relaxed text-[#1C1F29] ${
                  !expanded && isLongBio ? 'line-clamp-5' : ''
                }`}
              >
                {bio}
              </p>
              {isLongBio && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-2 text-sm font-medium text-[#283987] hover:text-[#1F2D6C]"
                >
                  {expanded ? 'See less' : 'See more'}
                </button>
              )}
            </div>
          ) : isOwner ? (
            <button
              type="button"
              onClick={() => onEditAbout?.()}
              className="mt-3 w-full rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-left text-sm text-[#5C6271] hover:border-[#283987] hover:text-[#283987]"
            >
              Add your bio to tell learners and peers about your background.
            </button>
          ) : (
            <p className="mt-3 text-sm text-[#5C6271]">No bio added yet.</p>
          )}
        </div>

        {/* Right: Contact Details & Skills */}
        <div className="space-y-6 lg:col-span-5">
          {showEmail && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
                EMAIL ADDRESS
              </h3>
              <a
                href={`mailto:${profile.email}`}
                className="mt-1.5 inline-flex items-center gap-2 text-sm font-medium text-[#283987] hover:text-[#1F2D6C]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{profile.email}</span>
              </a>
            </div>
          )}

          {(activeSocials.length > 0 || isOwner) && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
                SOCIAL MEDIA
              </h3>
              {activeSocials.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {activeSocials.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.key}
                        href={socialLinks[item.key]}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        aria-label={item.label}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E3E8F0] bg-white text-[#1C1F29] transition-colors hover:border-[#283987] hover:bg-[#EFF2F9] hover:text-[#283987]"
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">{item.label}</span>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-[#5C6271]">No social links added yet.</p>
              )}
            </div>
          )}

          {(skills.length > 0 || isOwner) && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
                SKILLS
              </h3>
              {skills.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[#F3F2F4] px-3 py-1 text-xs font-medium text-[#1C1F29]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-sm text-[#5C6271]">
                  Add up to 15 skills from the competency catalogue.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
