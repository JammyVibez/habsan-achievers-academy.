import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { decimalToNumber } from '@/lib/grades';
import { getCurrentTermAndSession } from '@/lib/report-card';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const [totalStudents, rosterStudents] = await Promise.all([
    prisma.student.count(),
    prisma.student.findMany({
      select: { id: true, classLevel: true },
    }),
  ]);
  const ctx = await getCurrentTermAndSession();
  if (!ctx) {
    const classTotals = new Map<string, number>();
    for (const student of rosterStudents) {
      classTotals.set(student.classLevel, (classTotals.get(student.classLevel) ?? 0) + 1);
    }
    return NextResponse.json({
      totalStudents,
      uploaded: 0,
      pending: rosterStudents.length,
      averageScore: null,
      byClass: Array.from(classTotals, ([classLevel, total]) => ({
        classLevel,
        totalStudents: total,
        uploaded: 0,
        pending: total,
        average: null,
      })),
      bySubject: [],
    });
  }

  const results = await prisma.result.findMany({
    where: { termId: ctx.term.id, sessionId: ctx.session.id },
    select: { total: true, student: { select: { id: true, classLevel: true, status: true } }, subject: { select: { name: true } } },
  });

  const uploadedStudentIds = new Set(results.map((result) => result.student.id));
  const uploaded = uploadedStudentIds.size;
  const rosterStudentCount = rosterStudents.length;
  const avg = results.length > 0 ? results.reduce((sum, result) => sum + decimalToNumber(result.total), 0) / results.length : null;

  const classTotals = new Map<string, number>();
  for (const student of rosterStudents) classTotals.set(student.classLevel, (classTotals.get(student.classLevel) ?? 0) + 1);
  const classUploadedStudents = new Map<string, Set<string>>();
  const classScores = new Map<string, { count: number; scoreSum: number }>();
  for (const r of results) {
    const k = r.student.classLevel;
    const uploadedIds = classUploadedStudents.get(k) ?? new Set<string>();
    uploadedIds.add(r.student.id);
    classUploadedStudents.set(k, uploadedIds);
    const prev = classScores.get(k) ?? { count: 0, scoreSum: 0 };
    classScores.set(k, { count: prev.count + 1, scoreSum: prev.scoreSum + decimalToNumber(r.total) });
  }

  const byClass = Array.from(classTotals.entries()).map(([classLevel, total]) => {
    const uploadedCount = classUploadedStudents.get(classLevel)?.size ?? 0;
    const scores = classScores.get(classLevel) ?? { count: 0, scoreSum: 0 };
    return {
      classLevel,
      totalStudents: total,
      uploaded: uploadedCount,
      pending: Math.max(0, total - uploadedCount),
      average: scores.count > 0 ? Number((scores.scoreSum / scores.count).toFixed(1)) : null,
    };
  });

  const subjectTotals = new Map<string, { count: number; scoreSum: number; highest: number; lowest: number }>();
  for (const r of results) {
    const key = r.subject.name;
    const score = decimalToNumber(r.total);
    const prev = subjectTotals.get(key);
    subjectTotals.set(
      key,
      prev
        ? { count: prev.count + 1, scoreSum: prev.scoreSum + score, highest: Math.max(prev.highest, score), lowest: Math.min(prev.lowest, score) }
        : { count: 1, scoreSum: score, highest: score, lowest: score },
    );
  }

  const bySubject = Array.from(subjectTotals.entries())
    .map(([subject, stats]) => ({
      subject,
      count: stats.count,
      average: Number((stats.scoreSum / stats.count).toFixed(1)),
      highest: Number(stats.highest.toFixed(1)),
      lowest: Number(stats.lowest.toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return NextResponse.json({
    totalStudents,
    uploaded,
    pending: Math.max(0, rosterStudentCount - uploaded),
    averageScore: avg === null ? null : Number(avg.toFixed(1)),
    byClass,
    bySubject,
  });
}
