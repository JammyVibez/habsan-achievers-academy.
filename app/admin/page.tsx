import Link from 'next/link';
import {
  Users,
  GraduationCap,
  Wallet,
  CalendarCheck,
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  FileText,
  UserPlus,
  Bell,
  CheckCircle2,
} from 'lucide-react';
import { getAdminDashboardSnapshot } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

function formatNgn(n: number) {
  const amount = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(n);
  return `NGN ${amount}`;
}

function StatTile({
  label,
  value,
  detail,
  icon: Icon,
  accent = 'plain',
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Users;
  accent?: 'plain' | 'mint' | 'sand' | 'slate';
}) {
  const accents = {
    plain: 'bg-card',
    mint: 'bg-[#eef3ec]',
    sand: 'bg-cream',
    slate: 'bg-[#eef1f4]',
  } as const;

  return (
    <div className={`rounded-lg border border-border ${accents[accent]} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-forest shadow-sm ring-1 ring-forest/5">
          <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>
      <p
        className={`mt-3 font-sans font-semibold leading-none tabular-nums tracking-tight text-forest ${
          value.length > 8 ? 'text-[19px]' : 'text-[26px]'
        }`}
      >
        {value}
      </p>
      <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{detail}</p>
    </div>
  );
}

const quickActions = [
  { href: '/admin/students', label: 'Student records', detail: 'Add, search, update', icon: UserPlus },
  { href: '/admin/results', label: 'Results', detail: 'Upload and publish', icon: ClipboardList },
  { href: '/admin/admissions-applications', label: 'Admissions', detail: 'Review applications', icon: FileText },
  { href: '/admin/classes', label: 'Classes', detail: 'Registers and transfers', icon: Users },
  { href: '/admin/noticeboard', label: 'Noticeboard', detail: 'Post an announcement', icon: Bell },
  { href: '/admin/settings', label: 'Settings', detail: 'School configuration', icon: CheckCircle2 },
];

export default async function AdminDashboardPage() {
  let snapshot: Awaited<ReturnType<typeof getAdminDashboardSnapshot>>;
  try {
    snapshot = await getAdminDashboardSnapshot();
  } catch {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-6">
        <h2 className="font-heading text-lg font-semibold text-destructive">Dashboard unavailable</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The dashboard could not load school data. Check that the database is reachable and that DATABASE_URL is set.
        </p>
      </div>
    );
  }

  const {
    studentCount,
    teacherCount,
    revenueThisMonth,
    newStudentsThisMonth,
    activities,
    studentsByClass,
    currentSession,
    currentTerm,
    attendance,
    pendingAdmissions,
    subjectCount,
  } = snapshot;

  const maxClassCount = studentsByClass.reduce((max, row) => Math.max(max, row.count), 0) || 1;

  return (
    <div className="space-y-6">
      {/* Editorial page header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">School overview</p>
          <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
            Dashboard
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {studentCount.toLocaleString()} {studentCount === 1 ? 'student' : 'students'}
            <span aria-hidden="true" className="px-1.5 text-border">|</span>
            {studentsByClass.length} {studentsByClass.length === 1 ? 'class' : 'classes'}
            <span aria-hidden="true" className="px-1.5 text-border">|</span>
            {teacherCount.toLocaleString()} staff
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-forest">
            <CalendarCheck className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
            {currentSession ?? 'No active session'}
            {currentTerm ? <span className="text-muted-foreground">&middot; {currentTerm}</span> : null}
          </span>
          <Link href="/admin/students" className="btn-forest h-9 px-4 text-[13px]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Add student
          </Link>
        </div>
      </div>

      {/* Real metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Total students"
          value={studentCount.toLocaleString()}
          detail={`${newStudentsThisMonth} enrolled this month`}
          icon={GraduationCap}
          accent="mint"
        />
        <StatTile
          label="Staff"
          value={teacherCount.toLocaleString()}
          detail={`${subjectCount} active subjects`}
          icon={Users}
          accent="slate"
        />
        <StatTile
          label="Attendance today"
          value={attendance.rate === null ? '—' : `${attendance.rate}%`}
          detail={
            attendance.marked === 0
              ? 'No register submitted today'
              : `${attendance.present} present of ${attendance.marked} marked`
          }
          icon={CalendarCheck}
          accent="sand"
        />
        <StatTile
          label="Fees collected"
          value={formatNgn(revenueThisMonth)}
          detail="Paid PIN orders this month"
          icon={Wallet}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Enrolment by class */}
        <section className="rounded-lg border border-border bg-card lg:col-span-2">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-forest">Students by class</h2>
              <p className="text-[11.5px] text-muted-foreground">Active enrolment across the school</p>
            </div>
            <Link
              href="/admin/classes"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:text-gold-deep"
            >
              Classes <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </header>

          <div className="p-4 sm:p-5">
            {studentsByClass.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No active students yet. Add a student or approve an admission to see enrolment here.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {studentsByClass.map((row) => (
                  <li key={row.classLevel} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 truncate text-[12.5px] font-medium text-forest sm:w-36">
                      {row.classLevel}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-forest/75"
                        style={{ width: `${Math.max(4, (row.count / maxClassCount) * 100)}%` }}
                      />
                    </span>
                    <span className="w-8 shrink-0 text-right text-[12.5px] tabular-nums text-muted-foreground">
                      {row.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Attendance breakdown */}
        <section className="rounded-lg border border-border bg-card">
          <header className="border-b border-border px-4 py-3.5 sm:px-5">
            <h2 className="font-heading text-[15px] font-semibold text-forest">Attendance summary</h2>
            <p className="text-[11.5px] text-muted-foreground">Today&apos;s submitted registers</p>
          </header>
          <div className="space-y-3 p-4 sm:p-5">
            {[
              { label: 'Present', value: attendance.present, tone: 'bg-forest' },
              { label: 'Late', value: attendance.late, tone: 'bg-gold' },
              { label: 'Absent', value: attendance.absent, tone: 'bg-destructive/70' },
              { label: 'Excused', value: attendance.excused, tone: 'bg-muted-foreground/40' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 text-[12.5px]">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${row.tone}`} />
                  {row.label}
                </span>
                <span className="font-medium tabular-nums text-forest">{row.value}</span>
              </div>
            ))}
            <p className="border-t border-border pt-3 text-[11.5px] leading-relaxed text-muted-foreground">
              {attendance.marked === 0
                ? 'Class teachers have not submitted attendance today.'
                : `${attendance.marked} records marked across all classes.`}
            </p>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Quick actions */}
        <section className="rounded-lg border border-border bg-card">
          <header className="border-b border-border px-4 py-3.5 sm:px-5">
            <h2 className="font-heading text-[15px] font-semibold text-forest">Quick actions</h2>
            <p className="text-[11.5px] text-muted-foreground">Common administrative tasks</p>
          </header>
          <ul className="divide-y divide-border">
            {quickActions.map((action) => (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-forest">
                    <action.icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-forest">{action.label}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{action.detail}</span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-forest"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Recent activity */}
        <section className="rounded-lg border border-border bg-card">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-forest">Recent activity</h2>
              <p className="text-[11.5px] text-muted-foreground">Applications and accounts</p>
            </div>
            {pendingAdmissions > 0 ? (
              <Link
                href="/admin/admissions-applications"
                className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-2 py-1 text-[11px] font-semibold text-gold-deep"
              >
                {pendingAdmissions} pending
              </Link>
            ) : null}
          </header>

          <div className="p-4 sm:p-5">
            {activities.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No recent admissions or sign-ups yet.
              </p>
            ) : (
              <ul className="space-y-3.5">
                {activities.map((activity, index) => (
                  <li key={`${activity.type}-${index}`} className="flex items-start gap-3">
                    <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-forest">
                      {activity.type === 'admission' ? (
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] leading-snug text-forest">{activity.action}</p>
                      <p className="text-[11px] text-muted-foreground">{activity.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
