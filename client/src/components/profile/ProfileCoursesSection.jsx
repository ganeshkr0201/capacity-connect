import { CourseCard } from '@/components/trainee/CourseCard.jsx';

export function ProfileCoursesSection({ courses = [], isOwner = false }) {
  const publishedCourses = Array.isArray(courses)
    ? courses.filter((c) => !c.status || c.status === 'published')
    : [];

  return (
    <section
      id="courses"
      aria-labelledby="courses-heading"
      className="scroll-mt-32 border-b border-[#E3E8F0] py-8"
    >
      <h2 id="courses-heading" className="mb-5 text-xl font-bold text-[#1C1F29]">
        Courses
      </h2>

      {publishedCourses.length === 0 ? (
        isOwner ? (
          <div className="rounded-xl border border-dashed border-[#E3E8F0] bg-[#FDFDFD] p-5 text-sm text-[#5C6271]">
            Publish a course to feature it on your trainer profile.
          </div>
        ) : (
          <p className="text-sm text-[#5C6271]">No published courses yet.</p>
        )
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {publishedCourses.map((course) => (
            <CourseCard key={course.id || course.slug} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
