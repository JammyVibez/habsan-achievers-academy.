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

/**
 * Record an admin action that has already been committed, using its own connection.
 * Use this for simple route handlers; pass a transaction client to writeAdminAudit
 * when the audit row must commit atomically with the change.
 */
export async function auditAdminRequest(
  request: NextRequest,
  userId: string,
  action: string,
  entityType: string,
  entityId?: string | null,
  oldValues?: unknown,
  newValues?: unknown,
) {
  try {
    await writeAdminAudit(prisma, {
      userId,
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      ...requestAuditMetadata(request),
    });
  } catch (error) {
    // A failed audit write must not roll back a completed admin action; surface it in logs instead.
    console.error('Audit log write failed:', error);
  }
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
