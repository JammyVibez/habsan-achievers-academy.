import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { requestAuditMetadata, writeAdminAudit } from '@/lib/admin-audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const [resources, assignments, subjects] = await Promise.all([
    prisma.learningResource.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { subject: { select: { name: true } } },
    }),
    prisma.assignment.findMany({
      orderBy: { dueDate: 'desc' },
      take: 200,
      include: { subject: { select: { name: true } } },
    }),
    prisma.subject.findMany({ where: { isActive: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
  ]);

  return NextResponse.json({
    subjects,
    resources: resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      description: resource.description ?? '',
      type: resource.type,
      url: resource.url,
      classLevel: resource.classLevel ?? '',
      subject: resource.subject?.name ?? '',
      createdAt: resource.createdAt.toISOString(),
    })),
    assignments: assignments.map((assignment) => ({
      id: assignment.id,
      title: assignment.title,
      instructions: assignment.instructions,
      classLevel: assignment.classLevel ?? '',
      subject: assignment.subject?.name ?? '',
      dueDate: assignment.dueDate.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: {
    kind?: string;
    title?: string;
    description?: string;
    instructions?: string;
    type?: string;
    url?: string;
    subjectId?: string;
    classLevel?: string;
    dueDate?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const kind = String(body.kind ?? 'resource');
  const title = String(body.title ?? '').trim();
  const subjectId = String(body.subjectId ?? '').trim() || null;
  const classLevel = String(body.classLevel ?? '').trim() || null;

  if (!title) return NextResponse.json({ error: 'A title is required' }, { status: 400 });

  if (kind === 'assignment') {
    const instructions = String(body.instructions ?? '').trim();
    if (!instructions) return NextResponse.json({ error: 'Add the assignment instructions' }, { status: 400 });
    const due = body.dueDate ? new Date(body.dueDate) : null;
    if (!due || Number.isNaN(due.getTime())) {
      return NextResponse.json({ error: 'Choose a due date' }, { status: 400 });
    }
    const assignment = await prisma.$transaction(async (tx) => {
      const created = await tx.assignment.create({
        data: {
          title,
          instructions,
          subjectId,
          classLevel,
          dueDate: due,
          createdById: admin.userId,
        },
      });
      await writeAdminAudit(tx, {
        userId: admin.userId,
        action: 'assignment.create',
        entityType: 'Assignment',
        entityId: created.id,
        newValues: { title, classLevel, dueDate: due.toISOString() },
        ...requestAuditMetadata(request),
      });
      return created;
    });
    return NextResponse.json({ success: true, id: assignment.id });
  }

  const url = String(body.url ?? '').trim();
  if (!url) return NextResponse.json({ error: 'Add a link to the material' }, { status: 400 });
  if (!/^https?:\/\//i.test(url)) {
    return NextResponse.json({ error: 'The link must start with http:// or https://' }, { status: 400 });
  }
  const type = ['document', 'video', 'link'].includes(String(body.type)) ? String(body.type) : 'document';

  const resource = await prisma.$transaction(async (tx) => {
    const created = await tx.learningResource.create({
      data: {
        title,
        description: String(body.description ?? '').trim() || null,
        type,
        url,
        subjectId,
        classLevel,
      },
    });
    await writeAdminAudit(tx, {
      userId: admin.userId,
      action: 'resource.create',
      entityType: 'LearningResource',
      entityId: created.id,
      newValues: { title, url, type, classLevel },
      ...requestAuditMetadata(request),
    });
    return created;
  });

  return NextResponse.json({ success: true, id: resource.id });
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  const kind = request.nextUrl.searchParams.get('kind') === 'assignment' ? 'assignment' : 'resource';
  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'An id is required' }, { status: 400 });

  try {
    await prisma.$transaction(async (tx) => {
      if (kind === 'assignment') {
        const existing = await tx.assignment.findUnique({ where: { id }, select: { title: true } });
        if (!existing) throw new Error('ASSIGNMENT_NOT_FOUND');
        await tx.assignment.delete({ where: { id } });
        await writeAdminAudit(tx, {
          userId: admin.userId,
          action: 'assignment.delete',
          entityType: 'Assignment',
          entityId: id,
          oldValues: existing,
          ...requestAuditMetadata(request),
        });
      } else {
        const existing = await tx.learningResource.findUnique({ where: { id }, select: { title: true } });
        if (!existing) throw new Error('RESOURCE_NOT_FOUND');
        await tx.learningResource.delete({ where: { id } });
        await writeAdminAudit(tx, {
          userId: admin.userId,
          action: 'resource.delete',
          entityType: 'LearningResource',
          entityId: id,
          oldValues: existing,
          ...requestAuditMetadata(request),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'ASSIGNMENT_NOT_FOUND') {
      return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'RESOURCE_NOT_FOUND') {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }
    console.error('Admin e-learning delete error:', error);
    return NextResponse.json({ error: 'Could not delete this item. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
