import { redirect } from 'next/navigation';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getCurrentUser } from '@/lib/current-user';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const TONE: Record<string, string> = {
  present: 'border-forest/30 bg-secondary text-forest',
  late: 'border-gold/40 bg-cream text-forest',
  absent: 'border-destructive/30 bg-destructive/5 text-destructive',
  excused: 'border-border bg-muted text-muted-foreground',
};

export default async function StudentAttendancePage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'student') redirect('/login');

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    select: { id: true, classLevel: true },
  });
  if (!student) redirect('/login');

  const records = await prisma.attendance.findMany({
    where: { studentId: student.id },
    orderBy: { date: 'desc' },
    take: 90,
  });

  const total = records.length;
  const present = records.filter((record) => record.status === 'present').length;
  const late = records.filter((record) => record.status === 'late').length;
  const absent = records.filter((record) => record.status === 'absent').length;
  const excused = records.filter((record) => record.status === 'excused').length;
  const percentage = total > 0 ? Math.round(((present + late) / total) * 100) : null;

  const stats = [
    { label: 'Days recorded', value: total },
    { label: 'Present', value: present },
    { label: 'Late', value: late },
    { label: 'Absent', value: absent + excused },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Student portal</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          Attendance
        </h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Your register for {student.classLevel}
          {percentage === null ? '.' : ` · ${percentage}% attendance across recorded days.`}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{stat.label}</p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Recent register</CardTitle>
          <CardDescription>The last {Math.min(records.length, 90)} recorded days.</CardDescription>
        </CardHeader>
        {records.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
            Your attendance has not been recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {records.map((record) => (
              <li key={record.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <span className="text-[13px] text-forest">{format(record.date, 'EEEE d MMM yyyy')}</span>
                <span className="flex-1 truncate text-[12px] text-muted-foreground">{record.remarks ?? ''}</span>
                <Badge variant="outline" className={`text-[10px] uppercase tracking-[0.12em] ${TONE[record.status] ?? ''}`}>
                  {record.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
