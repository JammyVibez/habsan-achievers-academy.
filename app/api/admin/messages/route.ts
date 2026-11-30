import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { writeAdminAudit, requestAuditMetadata } from '@/lib/admin-audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const [total, unread, today, messages, participants] = await Promise.all([
    prisma.message.count(),
    prisma.message.count({ where: { readAt: null } }),
    prisma.message.count({ where: { createdAt: { gte: since } } }),
    prisma.message.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        sender: { select: { id: true, firstName: true, lastName: true, role: true } },
        recipient: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    }),
    prisma.message.groupBy({ by: ['senderId'] }),
  ]);

  return NextResponse.json({
    stats: { total, unread, today, senders: participants.length },
    messages: messages.map((m) => ({
      id: m.id,
      subject: m.subject,
      body: m.body,
      readAt: m.readAt?.toISOString() ?? null,
      createdAt: m.createdAt.toISOString(),
      sender: {
        id: m.sender.id,
        name: `${m.sender.firstName} ${m.sender.lastName}`.trim(),
        role: m.sender.role,
      },
      recipient: {
        id: m.recipient.id,
        name: `${m.recipient.firstName} ${m.recipient.lastName}`.trim(),
        role: m.recipient.role,
      },
    })),
  });
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Message id is required' }, { status: 400 });

  const existing = await prisma.message.findUnique({
    where: { id },
    select: { id: true, subject: true, senderId: true, recipientId: true },
  });
  if (!existing) return NextResponse.json({ error: 'Message not found' }, { status: 404 });

  await prisma.$transaction(async (tx) => {
    await tx.message.delete({ where: { id } });
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: 'message.delete',
      entityType: 'Message',
      entityId: id,
      oldValues: existing,
      ...requestAuditMetadata(request),
    });
  });

  return NextResponse.json({ success: true });
}
