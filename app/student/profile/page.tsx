import { notFound, redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentUser } from '@/lib/current-user';
import { prisma } from '@/lib/prisma';
import { format } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function StudentProfilePage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'student') redirect('/login');

  const student = await prisma.student.findUnique({ where: { userId: user.id } });
  if (!student) notFound();

  const rows = [
    { label: 'Full name', value: `${user.firstName} ${user.lastName}`.trim() },
    { label: 'Email', value: user.email },
    { label: 'Admission number', value: student.admissionNumber },
    { label: 'Class', value: student.classLevel },
    { label: 'Date of birth', value: format(student.dateOfBirth, 'd MMMM yyyy') },
    { label: 'Gender', value: student.gender },
    { label: 'Admitted', value: format(student.admissionDate, 'd MMMM yyyy') },
    { label: 'Status', value: student.status },
    { label: 'Parent / guardian', value: student.parentGuardianName },
    { label: 'Guardian phone', value: student.parentGuardianPhone },
    { label: 'Guardian email', value: student.parentGuardianEmail ?? '—' },
    { label: 'Address', value: student.address ?? '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Student portal</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          My profile
        </h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Details held on your school record. Ask the school office to correct anything that is wrong.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="font-heading text-[16px] text-forest">Record</CardTitle>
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
