import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import type { SubjectClassAssignment } from '@/lib/teacher-utils';
import { auditAdminRequest } from '@/lib/admin-audit';
import { getClassCatalog } from '@/lib/class-catalog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const [rows, subjects, classes] = await Promise.all([
    prisma.teacher.findMany({
      orderBy: { createdAt: 'desc' },
      take: 300,
      include: {
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
        subjects: { include: { subject: { select: { name: true } } } },
      },
    }),
    prisma.subject.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    getClassCatalog(),
  ]);

  const teachers = rows.map((t) => {
    const subjectNames = [...new Set(t.subjects.map((ts) => ts.subject.name))];
    const classes = [...new Set(t.subjects.map((ts) => ts.classLevel.trim()))];
    if (t.homeroomClass) classes.push(t.homeroomClass);

    return {
      id: t.id,
      userId: t.userId,
      firstName: t.user.firstName,
      lastName: t.user.lastName,
      staffId: t.staffId,
      name: `${t.user.firstName} ${t.user.lastName}`.trim(),
      email: t.user.email,
      phone: t.user.phone ?? '—',
      homeroomClass: t.homeroomClass ?? '',
      subjects: subjectNames,
      classes,
      subjectClassAssignments: t.subjects.map((ts) => ({
        subject: ts.subject.name,
        classLevel: ts.classLevel,
      })),
      status: t.status,
    };
  });

  if (request.nextUrl.searchParams.get('format') === 'csv') {
    const header = ['Staff ID', 'Name', 'Email', 'Phone', 'Homeroom', 'Subjects', 'Status'];
    const lines = [header.join(',')];
    for (const teacher of teachers) {
      const row = [
        teacher.staffId,
        teacher.name,
        teacher.email,
        teacher.phone,
        teacher.homeroomClass,
        teacher.subjects.join('; '),
        teacher.status,
      ].map((value) => {
        const text = String(value ?? '');
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
      });
      lines.push(row.join(','));
    }
    return new NextResponse(lines.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="teachers.csv"',
      },
    });
  }

  const assignedClasses = rows.flatMap((teacher) => teacher.subjects.map((assignment) => assignment.classLevel.trim()));
  return NextResponse.json({ teachers, subjects, classes: [...new Set([...classes, ...assignedClasses])].sort() });
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: {
    id?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    homeroomClass?: string;
    status?: 'active' | 'on_leave' | 'terminated';
    subjectClassAssignments?: SubjectClassAssignment[];
    transferSubjectClassAssignments?: SubjectClassAssignment[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.id) return NextResponse.json({ error: 'Teacher id is required' }, { status: 400 });

  const teacher = await prisma.teacher.findUnique({
    where: { id: body.id },
    include: { user: true, subjects: { include: { subject: { select: { name: true } } } } },
  });
  if (!teacher) return NextResponse.json({ error: 'Teacher not found' }, { status: 404 });

  const firstName = body.firstName?.trim();
  const lastName = body.lastName?.trim();
  const phone = body.phone?.trim();
  const homeroomClass = body.homeroomClass?.trim();
  if (body.subjectClassAssignments !== undefined && !Array.isArray(body.subjectClassAssignments)) {
    return NextResponse.json({ error: 'Subject assignments must be an array' }, { status: 400 });
  }
  if (body.transferSubjectClassAssignments !== undefined && !Array.isArray(body.transferSubjectClassAssignments)) {
    return NextResponse.json({ error: 'Transferred subject assignments must be an array' }, { status: 400 });
  }
  if (
    [...(body.subjectClassAssignments ?? []), ...(body.transferSubjectClassAssignments ?? [])].some(
      (assignment) => !assignment || typeof assignment.subject !== 'string' || typeof assignment.classLevel !== 'string' || !assignment.subject.trim() || !assignment.classLevel.trim(),
    )
  ) {
    return NextResponse.json({ error: 'Every subject assignment needs a subject and class' }, { status: 400 });
  }
  const assignments = (body.subjectClassAssignments ?? []).map((assignment) => ({
    subject: assignment.subject.trim(),
    classLevel: assignment.classLevel.trim(),
  }));
  const assignmentKeys = new Set<string>();
  for (const assignment of assignments) {
    const key = `${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`;
    if (assignmentKeys.has(key)) {
      return NextResponse.json({ error: `Duplicate subject/class assignment: ${assignment.subject} — ${assignment.classLevel}` }, { status: 400 });
    }
    assignmentKeys.add(key);
  }
  const transferAssignments = (body.transferSubjectClassAssignments ?? []).map((assignment) => ({
    subject: assignment.subject.trim(),
    classLevel: assignment.classLevel.trim(),
  }));
  const desiredAssignmentKeys = new Set(assignments.map((assignment) => `${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`));
  if (transferAssignments.some((assignment) => !desiredAssignmentKeys.has(`${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`))) {
    return NextResponse.json({ error: 'Transferred assignments must also be assigned to this teacher' }, { status: 400 });
  }

  if (firstName !== undefined && firstName.length === 0) {
    return NextResponse.json({ error: 'First name cannot be empty' }, { status: 400 });
  }
  if (lastName !== undefined && lastName.length === 0) {
    return NextResponse.json({ error: 'Last name cannot be empty' }, { status: 400 });
  }

  if (body.subjectClassAssignments !== undefined && assignments.length > 0) {
    const matchingSubjects = await prisma.subject.findMany({
      where: { name: { in: [...new Set(assignments.map((assignment) => assignment.subject))] } },
      select: { id: true, name: true },
    });
    const subjectIds = new Map(matchingSubjects.map((subject) => [subject.name, subject.id]));
    const unknownSubject = assignments.find((assignment) => !subjectIds.has(assignment.subject));
    if (unknownSubject) {
      return NextResponse.json({ error: `Subject not found: ${unknownSubject.subject}` }, { status: 400 });
    }
  }

  const currentAssignmentKeys = new Set(teacher.subjects.map((assignment) => `${assignment.subject.name.toLowerCase()}|${assignment.classLevel.toLowerCase()}`));
  const transferKeys = new Set([
    ...transferAssignments.map((assignment) => `${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`),
    ...assignments
      .filter((assignment) => !currentAssignmentKeys.has(`${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`))
      .map((assignment) => `${assignment.subject.toLowerCase()}|${assignment.classLevel.toLowerCase()}`),
  ]);

  let transferredAssignments = 0;
  await prisma.$transaction(async (tx) => {
    if (firstName !== undefined || lastName !== undefined || phone !== undefined) {
      await tx.user.update({
        where: { id: teacher.userId },
        data: {
          ...(firstName !== undefined ? { firstName } : {}),
          ...(lastName !== undefined ? { lastName } : {}),
          ...(phone !== undefined ? { phone: phone || null } : {}),
        },
      });
    }

    await tx.teacher.update({
      where: { id: teacher.id },
      data: {
        ...(homeroomClass !== undefined ? { homeroomClass: homeroomClass || null } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });

    if (body.subjectClassAssignments !== undefined) {
      const subjectsByName = await tx.subject.findMany({
        where: { name: { in: [...new Set(assignments.map((assignment) => assignment.subject))] } },
        select: { id: true, name: true },
      });
      const subjectIds = new Map(subjectsByName.map((subject) => [subject.name, subject.id]));
      const prepared = assignments.map((assignment) => ({
        subjectId: subjectIds.get(assignment.subject)!,
        classLevel: assignment.classLevel,
      }));

      await tx.teacherSubject.deleteMany({ where: { teacherId: teacher.id } });
      if (prepared.length > 0) {
        const preparedTransfers = prepared.filter((assignment) => {
          const subjectName = subjectsByName.find((subject) => subject.id === assignment.subjectId)?.name ?? '';
          return transferKeys.has(`${subjectName.toLowerCase()}|${assignment.classLevel.toLowerCase()}`);
        });
        if (preparedTransfers.length > 0) {
          const transferResult = await tx.teacherSubject.deleteMany({
            where: {
              teacherId: { not: teacher.id },
              OR: preparedTransfers.map(({ subjectId, classLevel }) => ({ subjectId, classLevel })),
            },
          });
          transferredAssignments = transferResult.count;
        }
        await tx.teacherSubject.createMany({
          data: prepared.map(({ subjectId, classLevel }) => ({
            teacherId: teacher.id,
            subjectId,
            classLevel,
          })),
        });
      }
    }
  });

  await auditAdminRequest(request, admin.userId, 'teacher.update', 'Teacher', teacher.id, {
    firstName: teacher.user.firstName,
    lastName: teacher.user.lastName,
    homeroomClass: teacher.homeroomClass,
    status: teacher.status,
  }, { firstName, lastName, phone, homeroomClass, status: body.status, subjectClassAssignments: body.subjectClassAssignments, transferSubjectClassAssignments: body.transferSubjectClassAssignments });

  return NextResponse.json({ success: true, transferredAssignments });
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Teacher id is required' }, { status: 400 });

  const teacher = await prisma.teacher.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });
  if (!teacher) return NextResponse.json({ error: 'Teacher not found' }, { status: 404 });

  await prisma.user.delete({ where: { id: teacher.userId } });
  await auditAdminRequest(request, admin.userId, 'teacher.delete', 'Teacher', id, { userId: teacher.userId });
  return NextResponse.json({ success: true });
}
