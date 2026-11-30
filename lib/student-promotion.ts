import type { Prisma } from '@prisma/client';

export type ClassDecisionAction = 'promote' | 'demote' | 'repeat';

export type ClassDecisionRow = {
  id: string;
  admissionNumber: string;
  name: string;
  currentClass: string;
  nextClass: string;
  action: ClassDecisionAction;
  note?: string | null;
};

/** "JSS 2 A" → class "JSS 2" + section "A"; "JSS 2A" and "Pre-Nursery" stay whole. */
export function splitClassLabel(label: string): { classLevel: string; section: string | null } {
  const trimmed = label.trim();
  const match = trimmed.match(/^(.*\S)\s+([A-Z])$/);
  if (!match) return { classLevel: trimmed, section: null };
  return { classLevel: match[1], section: match[2] };
}

/**
 * Apply reviewed class decisions in a small, fixed number of statements.
 * Updating each student one at a time took longer than Prisma's transaction
 * limit for a full class, so the request failed before anything was saved.
 */
export async function applyStudentClassDecisions(
  tx: Prisma.TransactionClient,
  rows: ClassDecisionRow[],
  actor: { userId: string; sessionId: string | null; ipAddress?: string | null; userAgent?: string | null },
): Promise<number> {
  const graduated = rows.filter((row) => row.action === 'promote' && row.nextClass === 'graduated');
  const moved = rows.filter((row) => row.action !== 'repeat' && !(row.action === 'promote' && row.nextClass === 'graduated'));

  if (graduated.length > 0) {
    await tx.student.updateMany({
      where: { id: { in: graduated.map((row) => row.id) } },
      data: { status: 'graduated' },
    });
  }

  const byDestination = new Map<string, string[]>();
  for (const row of moved) {
    const destination = splitClassLabel(row.nextClass);
    const key = JSON.stringify([destination.classLevel, destination.section]);
    byDestination.set(key, [...(byDestination.get(key) ?? []), row.id]);
  }

  for (const [key, ids] of byDestination) {
    const [classLevel, section] = JSON.parse(key) as [string, string | null];
    await tx.student.updateMany({ where: { id: { in: ids } }, data: { classLevel, section } });
  }

  await tx.studentClassHistory.createMany({
    data: rows.map((row) => ({
      studentId: row.id,
      previousClass: row.currentClass,
      newClass: row.nextClass,
      action: row.action,
      sessionId: actor.sessionId,
      note: row.note?.trim() || null,
      changedById: actor.userId,
    })),
  });

  await tx.auditLog.createMany({
    data: rows.map((row) => ({
      userId: actor.userId,
      action: `student.${row.action}`,
      entityType: 'student',
      entityId: row.id,
      oldValues: { class: row.currentClass, status: 'active' } as Prisma.InputJsonValue,
      newValues: { class: row.nextClass, action: row.action } as Prisma.InputJsonValue,
      ipAddress: actor.ipAddress ?? null,
      userAgent: actor.userAgent ?? null,
    })),
  });

  return rows.length;
}
