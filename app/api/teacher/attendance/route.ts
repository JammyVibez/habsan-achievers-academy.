import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserFromRequest } from '@/lib/require-user-api';

export const dynamic = 'force-dynamic';

const STATUSES = ['present', 'absent', 'late', 'excused'] as const;
type Status = (typeof STATUSES)[number];

function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

async function allowedClasses(userId: string, role: string): Promise<string[] | 'all'> {
  if (role === 'admin') return 'all';
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    include: { subjects: { select: { classLevel: true } } },
  });
  const classes = new Set((teacher?.subjects ?? []).map((item) => item.classLevel.trim()));
  if (teacher?.homeroomClass) classes.add(teacher.homeroomClass.trim());
  return Array.from(classes);
}

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'teacher' && auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const classes = await allowedClasses(auth.user.id, auth.user.role);
  const requested = request.nextUrl.searchParams.get('classLevel')?.trim();
  const classLevel = requested || (Array.isArray(classes) ? classes[0] : '');
  if (!classLevel) {
    return NextResponse.json({ classes: Array.isArray(classes) ? classes : [], classLevel: '', students: [], date: null });
  }
  if (Array.isArray(classes) && !classes.includes(classLevel)) {
    return NextResponse.json({ error: 'You are not assigned to that class' }, { status: 403 });
  }

  const dateValue = request.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
  const date = parseDate(dateValue);
  if (!date) return NextResponse.json({ error: 'Invalid date' }, { status: 400 });

  if (request.nextUrl.searchParams.get('format') === 'csv') {
    const from = parseDate(request.nextUrl.searchParams.get('from')) ?? new Date(new Date().setDate(new Date().getDate() - 30));
    const to = parseDate(request.nextUrl.searchParams.get('to')) ?? new Date();
    const rows = await prisma.attendance.findMany({
      where: { student: { classLevel }, date: { gte: from, lte: to } },
      orderBy: [{ date: 'asc' }, { student: { admissionNumber: 'asc' } }],
      include: {
        student: {
          select: { admissionNumber: true, user: { select: { firstName: true, lastName: true } } },
        },
      },
    });
    const lines = ['Date,Admission No,Student,Status,Remarks'];
    for (const row of rows) {
      const values = [
        row.date.toISOString().slice(0, 10),
        row.student.admissionNumber,
        `${row.student.user.firstName} ${row.student.user.lastName}`.trim(),
        row.status,
        row.remarks ?? '',
      ].map((value) => {
        const text = String(value);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
      });
      lines.push(values.join(','));
    }
    return new NextResponse(lines.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="attendance-${classLevel.replace(/\s+/g, '-').toLowerCase()}.csv"`,
      },
    });
  }

  const [students, records] = await Promise.all([
    prisma.student.findMany({
      where: { classLevel, status: 'active' },
      orderBy: { user: { firstName: 'asc' } },
      select: {
        id: true,
        admissionNumber: true,
        user: { select: { firstName: true, lastName: true } },
      },
    }),
    prisma.attendance.findMany({
      where: { date, student: { classLevel } },
      select: { studentId: true, status: true, remarks: true },
    }),
  ]);

  const byStudent = new Map(records.map((record) => [record.studentId, record]));

  return NextResponse.json({
    classes: Array.isArray(classes) ? classes : [],
    classLevel,
    date: dateValue,
    students: students.map((student) => ({
      id: student.id,
      name: `${student.user.firstName} ${student.user.lastName}`.trim(),
      admissionNumber: student.admissionNumber,
      status: byStudent.get(student.id)?.status ?? null,
      remarks: byStudent.get(student.id)?.remarks ?? '',
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'teacher' && auth.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: { classLevel?: string; date?: string; records?: Array<{ studentId?: string; status?: string; remarks?: string }> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const classLevel = String(body.classLevel ?? '').trim();
  const date = parseDate(String(body.date ?? ''));
  if (!classLevel) return NextResponse.json({ error: 'Choose a class' }, { status: 400 });
  if (!date) return NextResponse.json({ error: 'Choose a valid date' }, { status: 400 });

  const classes = await allowedClasses(auth.user.id, auth.user.role);
  if (Array.isArray(classes) && !classes.includes(classLevel)) {
    return NextResponse.json({ error: 'You are not assigned to that class' }, { status: 403 });
  }

  const records = (Array.isArray(body.records) ? body.records : [])
    .map((record) => ({
      studentId: String(record.studentId ?? ''),
      status: record.status,
      remarks: String(record.remarks ?? '').trim() || null,
    }))
    .filter((record) => record.studentId);

  if (records.length === 0) return NextResponse.json({ error: 'No attendance to save' }, { status: 400 });
  if (records.some((record) => !isStatus(record.status))) {
    return NextResponse.json({ error: 'Every student needs a valid status' }, { status: 400 });
  }

  const students = await prisma.student.findMany({
    where: { id: { in: records.map((record) => record.studentId) }, classLevel },
    select: { id: true },
  });
  const valid = new Set(students.map((student) => student.id));
  const clean = records.filter((record) => valid.has(record.studentId));
  if (clean.length === 0) {
    return NextResponse.json({ error: 'None of those students belong to that class' }, { status: 400 });
  }

  await prisma.$transaction(
    clean.map((record) =>
      prisma.attendance.upsert({
        where: { studentId_date: { studentId: record.studentId, date } },
        create: {
          studentId: record.studentId,
          date,
          status: record.status as Status,
          remarks: record.remarks,
          markedById: auth.user.id,
        },
        update: {
          status: record.status as Status,
          remarks: record.remarks,
          markedById: auth.user.id,
        },
      }),
    ),
  );

  return NextResponse.json({ success: true, saved: clean.length });
}
