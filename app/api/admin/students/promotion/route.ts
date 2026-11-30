import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { getClassCatalog } from '@/lib/class-catalog';
import { requestAuditMetadata, writeAdminAudit } from '@/lib/admin-audit';

export const dynamic = 'force-dynamic';

type Decision = 'promote' | 'demote' | 'repeat';
type Row = { id: string; admissionNumber: string; name: string; currentClass: string; nextClass: string; action: Decision };

type ClassLevel = { section: number; grade: number; stream: string };

function levelKey(value: string): ClassLevel | null {
  const m = value.match(/^(Pre-Nursery|Nursery|Primary|JSS|SS)\s*(\d+)?\s*([A-Z])?$/i);
  if (!m) return null;
  const section = { 'pre-nursery': 0, nursery: 1, primary: 2, jss: 3, ss: 4 }[m[1].toLowerCase()];
  if (section === undefined) return null;
  return { section, grade: Number(m[2] ?? 0), stream: m[3] ?? '' };
}

function inferClass(current: string, classes: string[], action: Decision) {
  if (action === 'repeat') return current;
  const parsed = levelKey(current);
  if (!parsed) return null;
  const levelMap = new Map<string, { section: number; grade: number }>();
  for (const label of classes) {
    const value = levelKey(label);
    if (value) levelMap.set(`${value.section}:${value.grade}`, { section: value.section, grade: value.grade });
  }
  const levels = [...levelMap.values()].sort((a, b) => a.section - b.section || a.grade - b.grade);
  const currentIndex = levels.findIndex((level) => level.section === parsed.section && level.grade === parsed.grade);
  if (currentIndex < 0) return null;
  const destination = levels[currentIndex + (action === 'promote' ? 1 : -1)];
  if (!destination) return action === 'promote' && parsed.section === 4 && parsed.grade === 3 ? 'graduated' : null;
  const matching = classes.filter((label) => {
    const value = levelKey(label);
    return value?.section === destination.section && value.grade === destination.grade;
  });
  return matching.find((label) => levelKey(label)?.stream.toUpperCase() === parsed.stream.toUpperCase()) ?? matching.sort()[0] ?? null;
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;
  let body: { mode?: 'preview' | 'apply'; classLevel?: string; decisions?: Array<{ id: string; action: Decision; nextClass?: string; note?: string; expectedClass?: string }> };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }); }
  if (!['preview', 'apply'].includes(body.mode ?? '') || !Array.isArray(body.decisions) || body.decisions.length < 1 || body.decisions.length > 500) {
    return NextResponse.json({ error: 'Provide 1–500 student decisions and a valid mode.' }, { status: 400 });
  }
  const decisions = body.decisions;
  if (decisions.some((d) => !d.id || !['promote', 'demote', 'repeat'].includes(d.action))) {
    return NextResponse.json({ error: 'Each decision must identify a student and action.' }, { status: 400 });
  }
  const ids = [...new Set(decisions.map((d) => d.id))];
  if (ids.length !== decisions.length) return NextResponse.json({ error: 'A student appears more than once.' }, { status: 400 });

  const [classes, students, session] = await Promise.all([
    getClassCatalog(),
    prisma.student.findMany({ where: { id: { in: ids }, status: 'active' }, include: { user: { select: { firstName: true, lastName: true } } } }),
    prisma.academicSession.findFirst({ where: { isCurrent: true }, select: { id: true } }),
  ]);
  const scopedStudents = body.classLevel ? students.filter((student) => [student.classLevel, student.section].filter(Boolean).join(' ') === body.classLevel) : students;
  if (scopedStudents.length !== ids.length) return NextResponse.json({ error: 'Some selected students are missing, inactive, or outside the selected class.' }, { status: 409 });
  if (body.mode === 'apply' && decisions.some((decision) => decision.expectedClass && [scopedStudents.find((student) => student.id === decision.id)?.classLevel, scopedStudents.find((student) => student.id === decision.id)?.section].filter(Boolean).join(' ') !== decision.expectedClass)) {
    return NextResponse.json({ error: 'Student classes changed after preview. Refresh and review a new preview before applying.' }, { status: 409 });
  }

  const rows: Row[] = [];
  for (const student of scopedStudents) {
    const decision = decisions.find((d) => d.id === student.id)!;
    const currentLabel = [student.classLevel, student.section].filter(Boolean).join(' ');
    const inferred = inferClass(currentLabel, classes, decision.action);
    const destination = decision.nextClass?.trim() || inferred;
    if (!destination) return NextResponse.json({ error: `No destination can be inferred for ${student.admissionNumber}; choose a destination class explicitly.` }, { status: 400 });
    if (destination !== 'graduated' && !classes.includes(destination)) return NextResponse.json({ error: `Destination class "${destination}" is not in the class catalogue.` }, { status: 400 });
    rows.push({ id: student.id, admissionNumber: student.admissionNumber, name: `${student.user.firstName} ${student.user.lastName}`.trim(), currentClass: currentLabel, nextClass: destination, action: decision.action });
  }

  if (body.mode === 'preview') return NextResponse.json({ rows, currentSessionId: session?.id ?? null });

  const metadata = requestAuditMetadata(request);
  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      const decision = decisions.find((d) => d.id === row.id)!;
      if (decision.action === 'promote' && row.nextClass === 'graduated') {
        await tx.student.update({ where: { id: row.id }, data: { status: 'graduated' } });
      } else if (decision.action !== 'repeat') {
        const targetMatch = row.nextClass.match(/^(.*?)(?:\\s+([A-Z]))?$/);
        await tx.student.update({ where: { id: row.id }, data: { classLevel: targetMatch?.[1] ?? row.nextClass, section: targetMatch?.[2] ?? null } });
      }
      await tx.studentClassHistory.create({ data: {
        studentId: row.id, previousClass: row.currentClass, newClass: row.nextClass,
        action: decision.action, sessionId: session?.id ?? null, note: decision.note?.trim() || null, changedById: admin.userId,
      } });
      await writeAdminAudit(tx, {
        userId: admin.userId, action: `student.${decision.action}`, entityType: 'student', entityId: row.id,
        oldValues: { class: row.currentClass, status: 'active' }, newValues: { class: row.nextClass, action: decision.action }, ...metadata,
      });
    }
  });
  return NextResponse.json({ success: true, updated: rows.length });
}
