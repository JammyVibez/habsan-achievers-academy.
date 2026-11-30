import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { displayName, requireUserFromRequest } from '@/lib/require-user-api';

export const dynamic = 'force-dynamic';

const MAX_BODY = 4000;
const MAX_SUBJECT = 160;

type Contact = { id: string; name: string; role: string; detail: string };

async function loadContacts(user: {
  id: string;
  role: 'admin' | 'teacher' | 'student' | 'guest';
}): Promise<Contact[]> {
  if (user.role === 'admin') {
    const users = await prisma.user.findMany({
      where: { isActive: true, id: { not: user.id } },
      orderBy: [{ role: 'asc' }, { firstName: 'asc' }],
      take: 400,
      select: { id: true, firstName: true, lastName: true, role: true },
    });
    return users.map((u) => ({
      id: u.id,
      name: displayName(u),
      role: u.role,
      detail: u.role === 'teacher' ? 'Teaching staff' : u.role === 'student' ? 'Student' : 'Administrator',
    }));
  }

  if (user.role === 'teacher') {
    const teacher = await prisma.teacher.findUnique({
      where: { userId: user.id },
      include: { subjects: { select: { classLevel: true } } },
    });
    const classLevels = [...new Set((teacher?.subjects ?? []).map((s) => s.classLevel.trim()))];
    if (teacher?.homeroomClass) classLevels.push(teacher.homeroomClass.trim());

    const [staff, students] = await Promise.all([
      prisma.user.findMany({
        where: { isActive: true, role: { in: ['admin', 'teacher'] }, id: { not: user.id } },
        take: 150,
        select: { id: true, firstName: true, lastName: true, role: true },
      }),
      classLevels.length
        ? prisma.student.findMany({
            where: { classLevel: { in: classLevels }, status: 'active' },
            take: 300,
            select: { classLevel: true, user: { select: { id: true, firstName: true, lastName: true, role: true } } },
          })
        : Promise.resolve([]),
    ]);

    return [
      ...staff.map((u) => ({
        id: u.id,
        name: displayName(u),
        role: u.role,
        detail: u.role === 'admin' ? 'Administrator' : 'Teaching staff',
      })),
      ...students.map((s) => ({
        id: s.user.id,
        name: displayName(s.user),
        role: s.user.role,
        detail: s.classLevel,
      })),
    ];
  }

  const [staff, student] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, role: { in: ['admin', 'teacher'] } },
      take: 150,
      select: { id: true, firstName: true, lastName: true, role: true },
    }),
    prisma.student.findUnique({ where: { userId: user.id }, select: { classLevel: true } }),
  ]);

  return staff.map((u) => ({
    id: u.id,
    name: displayName(u),
    role: u.role,
    detail: u.role === 'admin' ? 'School office' : student ? `Teacher · ${student.classLevel}` : 'Teacher',
  }));
}

export async function GET(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;

  const [inboxRows, sentRows, unread, contacts] = await Promise.all([
    prisma.message.findMany({
      where: { recipientId: auth.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { sender: { select: { id: true, firstName: true, lastName: true, role: true } } },
    }),
    prisma.message.findMany({
      where: { senderId: auth.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { recipient: { select: { id: true, firstName: true, lastName: true, role: true } } },
    }),
    prisma.message.count({ where: { recipientId: auth.user.id, readAt: null } }),
    loadContacts(auth.user),
  ]);

  return NextResponse.json({
    unread,
    contacts,
    inbox: inboxRows.map((m) => ({
      id: m.id,
      subject: m.subject,
      body: m.body,
      readAt: m.readAt?.toISOString() ?? null,
      createdAt: m.createdAt.toISOString(),
      person: { id: m.sender.id, name: displayName(m.sender), role: m.sender.role },
    })),
    sent: sentRows.map((m) => ({
      id: m.id,
      subject: m.subject,
      body: m.body,
      readAt: m.readAt?.toISOString() ?? null,
      createdAt: m.createdAt.toISOString(),
      person: { id: m.recipient.id, name: displayName(m.recipient), role: m.recipient.role },
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;

  let payload: { recipientId?: string; recipientRole?: string; subject?: string; body?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const body = String(payload.body ?? '').trim();
  const subject = String(payload.subject ?? '').trim().slice(0, MAX_SUBJECT) || null;
  if (!body) return NextResponse.json({ error: 'Write a message before sending' }, { status: 400 });
  if (body.length > MAX_BODY) return NextResponse.json({ error: 'Message is too long' }, { status: 400 });

  // Admin broadcast to a role.
  if (payload.recipientRole && payload.recipientRole !== 'one') {
    if (auth.user.role !== 'admin') {
      return NextResponse.json({ error: 'Only administrators can broadcast' }, { status: 403 });
    }
    const roleFilter =
      payload.recipientRole === 'students'
        ? { role: 'student' as const }
        : payload.recipientRole === 'teachers'
          ? { role: 'teacher' as const }
          : { role: { in: ['student', 'teacher'] as Array<'student' | 'teacher'> } };
    const recipients = await prisma.user.findMany({
      where: { isActive: true, id: { not: auth.user.id }, ...roleFilter },
      take: 500,
      select: { id: true },
    });
    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No active recipients for that group' }, { status: 400 });
    }
    await prisma.message.createMany({
      data: recipients.map((r) => ({ senderId: auth.user.id, recipientId: r.id, subject, body })),
    });
    return NextResponse.json({ success: true, delivered: recipients.length });
  }

  const recipientId = String(payload.recipientId ?? '').trim();
  if (!recipientId) return NextResponse.json({ error: 'Choose a recipient' }, { status: 400 });
  if (recipientId === auth.user.id) {
    return NextResponse.json({ error: 'Choose someone other than yourself' }, { status: 400 });
  }

  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: { id: true, isActive: true },
  });
  if (!recipient?.isActive) return NextResponse.json({ error: 'Recipient not found' }, { status: 404 });

  const message = await prisma.message.create({
    data: { senderId: auth.user.id, recipientId, subject, body },
    select: { id: true, createdAt: true },
  });

  return NextResponse.json({ success: true, id: message.id, createdAt: message.createdAt.toISOString() });
}
