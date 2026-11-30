import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { decimalToNumber } from '@/lib/grades';
import { getCurrentTermAndSession } from '@/lib/report-card';

export const dynamic = 'force-dynamic';

function cell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const current = await getCurrentTermAndSession();
  const sessionId = request.nextUrl.searchParams.get('sessionId') || current?.session.id;
  const termId = request.nextUrl.searchParams.get('termId') || current?.term.id;
  const classLevel = request.nextUrl.searchParams.get('classLevel') || '';

  if (!sessionId || !termId) {
    return NextResponse.json({ error: 'No academic session or term is set' }, { status: 400 });
  }

  const results = await prisma.result.findMany({
    where: {
      sessionId,
      termId,
      ...(classLevel ? { student: { classLevel } } : {}),
    },
    orderBy: [{ student: { classLevel: 'asc' } }, { student: { admissionNumber: 'asc' } }, { subject: { name: 'asc' } }],
    take: 5000,
    include: {
      student: {
        select: {
          admissionNumber: true,
          classLevel: true,
          user: { select: { firstName: true, lastName: true } },
        },
      },
      subject: { select: { name: true } },
      session: { select: { sessionName: true } },
      term: { select: { termName: true } },
    },
  });

  const header = ['Admission No', 'Student', 'Class', 'Subject', 'Session', 'Term', 'CA1', 'CA2', 'Exam', 'Total', 'Grade', 'Remark'];
  const lines = [header.join(',')];
  for (const row of results) {
    lines.push(
      [
        row.student.admissionNumber,
        `${row.student.user.firstName} ${row.student.user.lastName}`.trim(),
        row.student.classLevel,
        row.subject.name,
        row.session.sessionName,
        row.term.termName,
        decimalToNumber(row.ca1),
        decimalToNumber(row.ca2),
        decimalToNumber(row.exam),
        decimalToNumber(row.total),
        row.grade ?? '',
        row.remark ?? '',
      ]
        .map(cell)
        .join(','),
    );
  }

  const filename = `results-${classLevel ? `${classLevel.replace(/\s+/g, '-').toLowerCase()}-` : ''}${sessionId.slice(0, 6)}.csv`;
  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
