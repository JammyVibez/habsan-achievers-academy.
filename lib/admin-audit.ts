import { Prisma } from '@prisma/client';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

type AuditClient = Prisma.TransactionClient | typeof prisma;

export function requestAuditMetadata(request: NextRequest) {
  return {
    ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
    userAgent: request.headers.get('user-agent')?.slice(0, 2000) || null,
  };
}

export async function writeAdminAudit(
  db: AuditClient,
  input: {
    userId: string;
    action: string;
    entityType: string;
    entityId?: string | null;
    oldValues?: unknown;
    newValues?: unknown;
    ipAddress?: string | null;
    userAgent?: string | null;
  },
) {
  return db.auditLog.create({
    data: {
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      oldValues: input.oldValues === undefined ? Prisma.DbNull : (input.oldValues as Prisma.InputJsonValue),
      newValues: input.newValues === undefined ? Prisma.DbNull : (input.newValues as Prisma.InputJsonValue),
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    },
  });
}
