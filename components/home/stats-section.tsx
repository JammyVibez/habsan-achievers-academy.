import { Users, GraduationCap, BookOpen } from "lucide-react"
import { prisma } from "@/lib/prisma"

/**
 * School facts shown on the homepage. Values come from the database so the page
 * never advertises figures that do not exist; if the database is unreachable the
 * section is omitted rather than showing invented numbers.
 */
export async function StatsSection() {
  let students = 0
  let teachers = 0
  let subjects = 0

  try {
    const [studentCount, teacherCount, subjectCount] = await Promise.all([
      prisma.student.count({ where: { status: "active" } }),
      prisma.teacher.count({ where: { status: "active" } }),
      prisma.subject.count({ where: { isActive: true } }),
    ])
    students = studentCount
    teachers = teacherCount
    subjects = subjectCount
  } catch {
    return null
  }

  const stats = [
    { icon: GraduationCap, value: students, label: students === 1 ? "Student enrolled" : "Students enrolled" },
    { icon: Users, value: teachers, label: teachers === 1 ? "Teaching staff" : "Teaching staff" },
    { icon: BookOpen, value: subjects, label: subjects === 1 ? "Subject offered" : "Subjects offered" },
  ]

  return (
    <section aria-label="Our school in numbers" className="border-y border-forest/10 bg-cream-deep py-12 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center text-center">
              <stat.icon className="mb-3 h-6 w-6 text-gold-deep" strokeWidth={1.6} aria-hidden="true" />
              <p className="font-heading text-3xl font-semibold text-forest md:text-4xl">
                {new Intl.NumberFormat("en-NG").format(stat.value)}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-forest/55 sm:text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
