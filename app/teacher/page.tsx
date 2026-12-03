import Link from "next/link"
import { ArrowRight, BookOpen, Calendar, ClipboardCheck, ClipboardList, Users } from "lucide-react"
import { getCurrentUser } from "@/lib/current-user"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getCurrentTermAndSession } from "@/lib/report-card"

export default async function TeacherDashboardPage() {
  const user = await getCurrentUser()
  if (!user || user.role !== "teacher") redirect("/login")

  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id },
    include: { subjects: { include: { subject: true } } },
  })
  if (!teacher) redirect("/login")

  const homeroom = teacher.homeroomClass?.trim() || null
  const assignedClasses = [...new Set(teacher.subjects.map((s) => s.classLevel.trim()))]
  const studentsCount =
    assignedClasses.length > 0
      ? await prisma.student.count({ where: { classLevel: { in: assignedClasses } } })
      : homeroom
        ? await prisma.student.count({ where: { classLevel: homeroom } })
        : 0
  const ctx = await getCurrentTermAndSession()
  const uploadedThisTerm = ctx
    ? await prisma.result.count({ where: { teacherId: teacher.id, termId: ctx.term.id, sessionId: ctx.session.id } })
    : 0
  const pendingResults = Math.max(0, studentsCount * Math.max(teacher.subjects.length, 1) - uploadedThisTerm)
  const subjectNames = [...new Set(teacher.subjects.map((s) => s.subject.name))]

  const stats = [
    { title: "My Students", value: String(studentsCount), icon: Users, detail: assignedClasses.length > 0 ? `${assignedClasses.length} assigned class(es)` : homeroom ? `Homeroom ${homeroom}` : "No class assignments yet", tone: "bg-[#eef3ec]" },
    { title: "Subjects Teaching", value: String(subjectNames.length), icon: BookOpen, detail: subjectNames.slice(0, 2).join(", ") || "No subjects assigned", tone: "bg-cream" },
    { title: "Results Uploaded", value: String(uploadedThisTerm), icon: ClipboardCheck, detail: ctx ? `${ctx.term.termName} · ${ctx.session.sessionName}` : "Current term not configured", tone: "bg-[#eef1f4]" },
    { title: "Pending Results", value: String(pendingResults), icon: Calendar, detail: "Estimated from class size and subjects", tone: "bg-white" },
  ]

  const recent = await prisma.result.findMany({
    where: { teacherId: teacher.id },
    orderBy: { updatedAt: "desc" },
    take: 6,
    include: { subject: { select: { name: true } }, student: { select: { classLevel: true } } },
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-7">
      <section className="relative isolate overflow-hidden rounded-lg bg-forest-deep px-5 py-6 text-white sm:px-8 sm:py-8">
        <div aria-hidden="true" className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-1 top-4 h-44 w-44 rounded-full border border-gold/20" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-soft">Teacher workspace</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {user.firstName}</h1>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/65">Your teaching overview, class assignments and academic progress—all in one place.</p>
          </div>
          <Link href="/teacher/results" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-gold px-4 text-[12px] font-semibold text-forest-deep transition-colors hover:bg-gold-soft">
            <ClipboardList className="h-4 w-4" /> Enter results <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-white/65">
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-gold-soft" />{ctx ? `${ctx.term.termName} · ${ctx.session.sessionName}` : "Current term not configured"}</span>
          {homeroom && <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-gold-soft" />Homeroom {homeroom}</span>}
          <span>{assignedClasses.length} assigned {assignedClasses.length === 1 ? "class" : "classes"}</span>
        </div>
      </section>

      <section aria-label="Teaching overview" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.title} className={`rounded-lg border border-border ${stat.tone} p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{stat.title}</p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-forest shadow-sm ring-1 ring-forest/5"><stat.icon className="h-4 w-4" strokeWidth={1.8} /></span>
            </div>
            <p className="mt-3 font-heading text-[26px] font-semibold leading-none tracking-tight text-forest">{stat.value}</p>
            <p className="mt-2 min-h-4 text-[11px] leading-snug text-muted-foreground">{stat.detail}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <section className="overflow-hidden rounded-lg border border-border bg-white xl:col-span-3">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-deep">Teaching load</p><h2 className="mt-1 font-heading text-[16px] font-semibold text-forest">Assigned subjects</h2></div>
            <Link href="/teacher/subjects" className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:text-gold-deep">View subjects <ArrowRight className="h-3.5 w-3.5" /></Link>
          </header>
          <div className="divide-y divide-border px-4 sm:px-5">
            {teacher.subjects.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">No subjects have been assigned yet.</p>
            ) : teacher.subjects.map((assignment) => (
              <div key={assignment.id} className="flex items-center gap-3 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-cream text-forest"><BookOpen className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-forest">{assignment.subject.name}</p><p className="mt-0.5 text-[11px] text-muted-foreground">Class: {assignment.classLevel || homeroom || "—"}</p></div>
                <span className="rounded-full bg-[#eef3ec] px-2.5 py-1 text-[10px] font-medium text-forest">Assigned</span>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-border bg-white xl:col-span-2">
          <header className="border-b border-border px-4 py-4 sm:px-5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-deep">Your work</p><h2 className="mt-1 font-heading text-[16px] font-semibold text-forest">Recent result activity</h2></header>
          <div className="divide-y divide-border px-4 sm:px-5">
            {recent.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">No result uploads yet.</p>
            ) : recent.map((result) => (
              <div key={result.id} className="flex items-start gap-3 py-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream text-gold-deep"><ClipboardCheck className="h-3.5 w-3.5" /></span>
                <div className="min-w-0"><p className="text-[12px] font-medium leading-snug text-forest">Uploaded {result.subject.name} result</p><p className="mt-1 text-[10.5px] text-muted-foreground">{result.student.classLevel} <span aria-hidden="true">·</span> {new Date(result.updatedAt).toLocaleDateString()}</p></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
