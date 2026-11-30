import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserFromRequest } from '@/lib/require-user-api';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireUserFromRequest(request);
  if (!auth.ok) return auth.response;

  const message = await prisma.message.findUnique({
    where: { id: params.id },
    select: { id: true, recipientId: true },
  });
  if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 });
  if (message.recipientId !== auth.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await prisma.message.update({ where: { id: message.id }, data: { readAt: new Date() } });
  return NextResponse.json({ success: true });
}
