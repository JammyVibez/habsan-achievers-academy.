import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserFromRequest } from '@/lib/require-user-api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'student') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const student = await prisma.student.findUnique({
    where: { userId: auth.user.id },
    select: { id: true, classLevel: true },
  });
  if (!student) return NextResponse.json({ error: 'Student record not found' }, { status: 404 });

  const records = await prisma.attendance.findMany({
    where: { studentId: student.id },
    orderBy: { date: 'desc' },
    take: 120,
    select: { date: true, status: true, remarks: true },
  });

  const total = records.length;
  const present = records.filter((record) => record.status === 'present').length;
  const late = records.filter((record) => record.status === 'late').length;
  const absent = records.filter((record) => record.status === 'absent').length;
  const excused = records.filter((record) => record.status === 'excused').length;
  const attended = present + late;

  return NextResponse.json({
    classLevel: student.classLevel,
    summary: {
      total,
      present,
      late,
      absent,
      excused,
      percentage: total > 0 ? Math.round((attended / total) * 100) : null,
    },
    records: records.map((record) => ({
      date: record.date.toISOString().slice(0, 10),
      status: record.status,
      remarks: record.remarks,
    })),
  });
}
