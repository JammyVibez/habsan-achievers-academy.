import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth-session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  const user = session
    ? await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, role: true, isActive: true },
      })
    : null;
  const signedIn = Boolean(user?.isActive);

  let classLevels: string[] = [];
  if (signedIn && user) {
    if (user.role === 'student') {
      const student = await prisma.student.findUnique({ where: { userId: user.id }, select: { classLevel: true } });
      classLevels = student ? [student.classLevel] : [];
    } else if (user.role === 'teacher') {
      const teacher = await prisma.teacher.findUnique({
        where: { userId: user.id },
        include: { subjects: { select: { classLevel: true } } },
      });
      classLevels = [...new Set((teacher?.subjects ?? []).map((item) => item.classLevel.trim()))];
      if (teacher?.homeroomClass) classLevels.push(teacher.homeroomClass.trim());
    }
  }

  const classFilter = signedIn && user?.role !== 'admin' && classLevels.length > 0 ? { in: classLevels } : undefined;
  const resourceWhere = classFilter
    ? { OR: [{ classLevel: null }, { classLevel: classFilter }] }
    : signedIn
      ? {}
      : { classLevel: null };

  const [resources, assignments] = await Promise.all([
    prisma.learningResource.findMany({
      where: resourceWhere,
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: { subject: { select: { name: true } } },
    }),
    signedIn && user?.role !== 'admin'
      ? prisma.assignment.findMany({
          where: classFilter ? { OR: [{ classLevel: null }, { classLevel: classFilter }] } : {},
          orderBy: { dueDate: 'asc' },
          take: 30,
          include: { subject: { select: { name: true } } },
        })
      : Promise.resolve([]),
  ]);

  let courses: Array<{ subject: string; classLevel: string; teacher: string }> = [];
  if (signedIn && user && classLevels.length > 0) {
    const links = await prisma.teacherSubject.findMany({
      where: { classLevel: { in: classLevels } },
      take: 60,
      include: {
        subject: { select: { name: true } },
        teacher: { select: { user: { select: { firstName: true, lastName: true } } } },
      },
    });
    courses = links.map((link) => ({
      subject: link.subject.name,
      classLevel: link.classLevel,
      teacher: `${link.teacher.user.firstName} ${link.teacher.user.lastName}`.trim(),
    }));
  }

  return NextResponse.json({
    signedIn,
    classLevels,
    courses,
    resources: resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      description: resource.description,
      type: resource.type,
      url: resource.url,
      classLevel: resource.classLevel,
      subject: resource.subject?.name ?? null,
      createdAt: resource.createdAt.toISOString(),
    })),
    assignments: assignments.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      instructions: assignment.instructions,
      classLevel: assignment.classLevel,
      subject: assignment.subject?.name ?? null,
      dueDate: assignment.dueDate.toISOString(),
    })),
  });
}
