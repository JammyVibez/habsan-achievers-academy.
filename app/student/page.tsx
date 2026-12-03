import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight, Award, BookOpen, Calendar, ClipboardList, GraduationCap, TrendingUp } from "lucide-react"
import { getCurrentUser } from "@/lib/current-user"
import { prisma } from "@/lib/prisma"
import { getCurrentTermAndSession } from "@/lib/report-card"
import { decimalToNumber } from "@/lib/grades"
import { listPublishedNotices } from "@/lib/notices"

export default async function StudentDashboardPage() {
  const user = await getCurrentUser()
  if (!user || user.role !== "student") redirect("/login")

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    include: { attendance: true },
  })
  if (!student) redirect("/login")

  const ctx = await getCurrentTermAndSession()
  const results = ctx
    ? await prisma.result.findMany({
        where: { studentId: student.id, termId: ctx.term.id, sessionId: ctx.session.id },
        select: { total: true },
      })
    : []
  const scores = results.map((r) => decimalToNumber(r.total))
  const average = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—"

  const attendanceTotal = student.attendance.length
  const attendanceGood = student.attendance.filter((a) => a.status === "present" || a.status === "late").length
  const attendanceRate = attendanceTotal > 0 ? `${Math.round((attendanceGood / attendanceTotal) * 100)}%` : "—"
  const classSize = await prisma.student.count({ where: { classLevel: student.classLevel } })
  const notices = await listPublishedNotices(4).catch(() => [])

  const stats = [
    { title: "Current Class", value: student.classLevel, icon: BookOpen, detail: "From student profile", tone: "bg-[#eef3ec]" },
    { title: "Current Average", value: average === "—" ? "—" : `${average}%`, icon: Award, detail: ctx ? `${ctx.term.termName}` : "Term not configured", tone: "bg-cream" },
    { title: "Attendance Rate", value: attendanceRate, icon: Calendar, detail: `${attendanceTotal} records`, tone: "bg-[#eef1f4]" },
    { title: "Class Size", value: String(classSize), icon: TrendingUp, detail: `${student.classLevel} students`, tone: "bg-white" },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-7">
      <section className="relative isolate overflow-hidden rounded-lg bg-forest-deep px-5 py-6 text-white sm:px-8 sm:py-8">
        <div aria-hidden="true" className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-1 top-4 h-44 w-44 rounded-full border border-gold/20" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-soft">Student workspace</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {user.firstName}</h1>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/65">Keep track of your learning, attendance and school updates throughout the term.</p>
          </div>
          <Link href="/student/results" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-gold px-4 text-[12px] font-semibold text-forest-deep transition-colors hover:bg-gold-soft">
            <ClipboardList className="h-4 w-4" /> View results <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-white/65">
          <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-gold-soft" />{student.classLevel}</span>
          <span>{ctx ? `${ctx.term.termName} · ${ctx.session.sessionName}` : "Current term not configured"}</span>
          <span>{classSize} students in your class</span>
        </div>
      </section>

      <section aria-label="Academic overview" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
          <header className="border-b border-border px-4 py-4 sm:px-5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-deep">Academic progress</p><h2 className="mt-1 font-heading text-[16px] font-semibold text-forest">Your results</h2></header>
          <div className="p-4 sm:p-5">
            <p className="max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">Grades are not shown here without your <strong className="font-semibold text-forest">result checking PIN</strong> issued by the school. Use the same PIN on the public Check Results page.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link href="/student/results" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-forest px-4 text-[12px] font-semibold text-white transition-colors hover:bg-forest-soft"><ClipboardList className="h-4 w-4" />Enter PIN &amp; view results<ArrowRight className="h-3.5 w-3.5" /></Link>
              <Link href="/pin-shop" className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-white px-4 text-[12px] font-semibold text-forest transition-colors hover:bg-cream">Where to get PIN</Link>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-border bg-white xl:col-span-2">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-deep">Stay informed</p><h2 className="mt-1 font-heading text-[16px] font-semibold text-forest">School notices</h2></div>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-cream text-gold-deep"><BookOpen className="h-4 w-4" /></span>
          </header>
          <div className="px-4 sm:px-5">
            {notices.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">No notices have been published.</p>
            ) : notices.map((notice) => (
              <div key={notice.id} className="border-b border-border py-3.5 last:border-0">
                <p className="text-[12.5px] font-medium leading-snug text-forest">{notice.title}</p>
                <p className="mt-1 text-[10.5px] text-muted-foreground">{notice.publishedAt ? new Date(notice.publishedAt).toLocaleDateString() : "Unpublished"}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
