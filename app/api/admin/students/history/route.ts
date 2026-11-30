import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1);
  const pageSize = 50;
  const [classChanges, auditLogs, changeCount, auditCount] = await Promise.all([
    prisma.studentClassHistory.findMany({
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      include: { student: { select: { admissionNumber: true, user: { select: { firstName: true, lastName: true } } } }, changedBy: { select: { firstName: true, lastName: true } }, session: { select: { sessionName: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      include: { user: { select: { firstName: true, lastName: true } } },
    }),
    prisma.studentClassHistory.count(), prisma.auditLog.count(),
  ]);
  const rows = [
    ...classChanges.map((entry) => ({
      id: `class-${entry.id}`, at: entry.createdAt, type: 'class_change', action: entry.action,
      actor: `${entry.changedBy.firstName} ${entry.changedBy.lastName}`.trim(),
      entity: `${entry.student.user.firstName} ${entry.student.user.lastName}`.trim(),
      admissionNumber: entry.student.admissionNumber,
      detail: `${entry.previousClass ?? '—'} → ${entry.newClass}${entry.session ? ` · ${entry.session.sessionName}` : ''}${entry.note ? ` · ${entry.note}` : ''}`,
    })),
    ...auditLogs.map((entry) => ({
      id: `audit-${entry.id}`, at: entry.createdAt, type: entry.entityType, action: entry.action,
      actor: entry.user ? `${entry.user.firstName} ${entry.user.lastName}`.trim() : 'System',
      entity: entry.entityId ?? entry.entityType, admissionNumber: '', detail: JSON.stringify(entry.newValues ?? {}),
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  return NextResponse.json({ rows, page, pageSize, total: changeCount + auditCount, hasMore: page * pageSize < changeCount + auditCount });
}
