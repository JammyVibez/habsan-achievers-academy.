import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { getCurrentTermAndSession, buildReportCardsForStudents } from '@/lib/report-card';
import { buildReportCardHtml } from '@/lib/report-card-html';
import { getClassCatalog } from '@/lib/class-catalog';
import { SCHOOL_BRAND } from '@/lib/school-brand';

export const dynamic = 'force-dynamic';

const MAX_STUDENTS_PER_LIST = 1000;
const MAX_STUDENTS_PER_BATCH = 50;

/** Public origin of this request, so logo links work behind a proxy too. */
function resolveOrigin(request: NextRequest): string {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!host) return request.nextUrl.origin;
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || request.nextUrl.protocol.replace(':', '');
  return `${proto}://${host}`;
}

type StudentListRow = {
  id: string;
  name: string;
  admissionNumber: string;
  classLevel: string;
  hasResults: boolean;
  resultCount: number;
};

async function listStudents(params: {
  classLevels: string[];
  search: string;
  sessionId: string | null;
  termId: string | null;
}): Promise<StudentListRow[]> {
  const rows = await prisma.student.findMany({
    where: {
      ...(params.classLevels.length > 0 ? { classLevel: { in: params.classLevels } } : {}),
      ...(params.search
        ? {
            OR: [
              { admissionNumber: { contains: params.search, mode: 'insensitive' as const } },
              { user: { firstName: { contains: params.search, mode: 'insensitive' as const } } },
              { user: { lastName: { contains: params.search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    },
    orderBy: [{ classLevel: 'asc' }, { admissionNumber: 'asc' }],
    take: MAX_STUDENTS_PER_LIST,
    select: {
      id: true,
      admissionNumber: true,
      classLevel: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  const counts = new Map<string, number>();
  if (rows.length > 0 && params.sessionId && params.termId) {
    const grouped = await prisma.result.groupBy({
      by: ['studentId'],
      where: {
        sessionId: params.sessionId,
        termId: params.termId,
        studentId: { in: rows.map((row) => row.id) },
      },
      _count: { _all: true },
    });
    for (const item of grouped) {
      counts.set(item.studentId, item._count._all);
    }
  }

  return rows.map((row) => {
    const resultCount = counts.get(row.id) ?? 0;
    return {
      id: row.id,
      name: `${row.user.firstName} ${row.user.lastName}`.trim(),
      admissionNumber: row.admissionNumber,
      classLevel: row.classLevel,
      hasResults: resultCount > 0,
      resultCount,
    };
  });
}

/** Lists the students, classes, sessions and terms for the bulk print screen. */
export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  try {
    const { searchParams } = new URL(request.url);
    const classLevels = (searchParams.get('classLevels') ?? '')
      .split(',')
      .map((level) => level.trim())
      .filter(Boolean);
    const search = (searchParams.get('search') ?? '').trim().slice(0, 80);

    const [sessions, catalogClasses, enrolledClasses, current] = await Promise.all([
      prisma.academicSession.findMany({
        orderBy: { startDate: 'desc' },
        include: {
          terms: { orderBy: { startDate: 'asc' }, select: { id: true, termName: true, isCurrent: true } },
        },
      }),
      getClassCatalog(),
      prisma.student.findMany({ distinct: ['classLevel'], select: { classLevel: true } }),
      getCurrentTermAndSession(),
    ]);

    const classes = [...new Set([...catalogClasses, ...enrolledClasses.map((row) => row.classLevel)])].sort((a, b) =>
      a.localeCompare(b),
    );

    const sessionId = searchParams.get('sessionId') || current?.session.id || sessions[0]?.id || null;
    const termId =
      searchParams.get('termId') ||
      current?.term.id ||
      sessions[0]?.terms.find((term) => term.isCurrent)?.id ||
      sessions[0]?.terms[0]?.id ||
      null;

    const students = await listStudents({ classLevels, search, sessionId, termId });

    return NextResponse.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        sessionName: session.sessionName,
        isCurrent: session.isCurrent,
        terms: session.terms,
      })),
      classes,
      current: sessionId && termId ? { sessionId, termId } : null,
      students,
    });
  } catch (error) {
    console.error('Bulk print student list error:', error);
    return NextResponse.json({ error: 'Failed to load students for bulk printing' }, { status: 500 });
  }
}

type BatchResult =
  | {
      studentId: string;
      status: 'ready';
      studentName: string;
      admissionNumber: string;
      className: string;
      term: string;
      html: string;
    }
  | {
      studentId: string;
      status: 'skipped' | 'failed';
      studentName: string;
      admissionNumber: string;
      className: string;
      reason: string;
    };

/** Builds the report card HTML for a batch of selected students, one card per student. */
export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: { sessionId?: string; termId?: string; studentIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
  const termId = typeof body.termId === 'string' ? body.termId : '';
  if (!sessionId || !termId) {
    return NextResponse.json({ error: 'sessionId and termId are required' }, { status: 400 });
  }

  const requestedIds = Array.isArray(body.studentIds)
    ? [...new Set(body.studentIds.filter((id): id is string => typeof id === 'string' && id.length > 0))]
    : [];
  if (requestedIds.length === 0) {
    return NextResponse.json({ error: 'Select at least one student.' }, { status: 400 });
  }
  if (requestedIds.length > MAX_STUDENTS_PER_BATCH) {
    return NextResponse.json(
      { error: `Send at most ${MAX_STUDENTS_PER_BATCH} students in one batch.` },
      { status: 400 },
    );
  }

  try {
    const term = await prisma.term.findFirst({
      where: { id: termId, sessionId },
      select: { id: true, termName: true },
    });
    if (!term) {
      return NextResponse.json({ error: 'The selected session and term were not found.' }, { status: 404 });
    }

    const students = await prisma.student.findMany({
      where: { id: { in: requestedIds } },
      orderBy: [{ classLevel: 'asc' }, { admissionNumber: 'asc' }],
      select: {
        id: true,
        admissionNumber: true,
        classLevel: true,
        user: { select: { firstName: true, lastName: true } },
      },
    });
    const byId = new Map(students.map((student) => [student.id, student]));
    const assetOrigin = resolveOrigin(request);
    const logoPath = SCHOOL_BRAND.logoPrintPath ?? SCHOOL_BRAND.logoPath;
    const logoSrc = `${assetOrigin}${logoPath}`;

    // One shared query set for every student in this batch, then the same numbers as a single card.
    const builtCards = await buildReportCardsForStudents(requestedIds, termId, sessionId);
    const builtById = new Map(builtCards.map((card) => [card.studentId, card.payload]));

    const results: BatchResult[] = [];

    for (const studentId of requestedIds) {
      const student = byId.get(studentId);
      if (!student) {
        results.push({
          studentId,
          status: 'skipped',
          studentName: 'Unknown student',
          admissionNumber: '—',
          className: '—',
          reason: 'Student record was not found. It may have been removed.',
        });
        continue;
      }

      const studentName = `${student.user.firstName} ${student.user.lastName}`.trim();
      const base = {
        studentId,
        studentName,
        admissionNumber: student.admissionNumber,
        className: student.classLevel,
      };

      try {
        const payload = builtById.get(studentId);
        if (!payload) {
          results.push({ ...base, status: 'skipped', reason: 'Student record or term was not found.' });
          continue;
        }
        if (payload.results.length === 0) {
          results.push({ ...base, status: 'skipped', reason: 'No results uploaded for this term.' });
          continue;
        }

        results.push({
          ...base,
          status: 'ready',
          term: payload.term,
          html: buildReportCardHtml(payload, { assetOrigin }),
        });
      } catch (error) {
        console.error(`Bulk print error for student ${studentId}:`, error);
        results.push({ ...base, status: 'failed', reason: 'The report card could not be built for this student.' });
      }
    }

    return NextResponse.json({
      termName: term.termName,
      logoSrc,
      logoPath,
      count: results.length,
      results,
    });
  } catch (error) {
    console.error('Bulk print batch error:', error);
    return NextResponse.json({ error: 'Failed to build the report cards for this batch' }, { status: 500 });
  }
}
