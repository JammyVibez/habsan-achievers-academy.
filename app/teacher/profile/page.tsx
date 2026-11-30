import { notFound, redirect } from 'next/navigation';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentUser } from '@/lib/current-user';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function TeacherProfilePage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'teacher') redirect('/login');

  const teacher = await prisma.teacher.findUnique({
    where: { userId: user.id },
    include: {
      subjects: { include: { subject: { select: { name: true } } } },
    },
  });
  if (!teacher) notFound();

  const subjects = [...new Set(teacher.subjects.map((link) => link.subject.name))];
  const classes = [...new Set(teacher.subjects.map((link) => link.classLevel))];

  const rows = [
    { label: 'Full name', value: `${user.firstName} ${user.lastName}`.trim() },
    { label: 'Email', value: user.email },
    { label: 'Staff ID', value: teacher.staffId },
    { label: 'Homeroom', value: teacher.homeroomClass?.trim() || '—' },
    { label: 'Employment', value: teacher.employmentType.replace('_', ' ') },
    { label: 'Joined', value: format(teacher.dateOfJoining, 'd MMMM yyyy') },
    { label: 'Status', value: teacher.status.replace('_', ' ') },
    { label: 'Qualification', value: teacher.qualification ?? '—' },
    { label: 'Specialisation', value: teacher.specialization ?? '—' },
    { label: 'Subjects', value: subjects.length ? subjects.join(', ') : 'None assigned' },
    { label: 'Classes', value: classes.length ? classes.join(', ') : 'None assigned' },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Teacher portal</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          My profile
        </h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Your staff record. Ask the school office to correct anything that is wrong.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Staff record</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-x-8 gap-y-4 pt-4 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label}>
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{row.label}</p>
              <p className="mt-0.5 text-[13.5px] text-foreground">{row.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
