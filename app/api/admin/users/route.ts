import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { auditAdminRequest } from '@/lib/admin-audit';
import { generateDefaultPassword } from '@/lib/student-utils';

export const dynamic = 'force-dynamic';

/**
 * Create an additional administrator account. Student and teacher accounts are
 * created with their records so they always have the right profile attached.
 */
export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;

  let body: { firstName?: string; lastName?: string; email?: string; phone?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const firstName = String(body.firstName ?? '').trim();
  const lastName = String(body.lastName ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const phone = String(body.phone ?? '').trim() || null;

  if (!firstName || !lastName) {
    return NextResponse.json({ error: 'First and last name are required' }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ error: 'An account with that email already exists' }, { status: 409 });
  }

  const rawPassword = String(body.password ?? '').trim() || generateDefaultPassword();
  if (rawPassword.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  const passwordHash = await hashPassword(rawPassword);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'admin',
      firstName,
      lastName,
      phone,
      isActive: true,
      passwordMustChange: true,
    },
    select: { id: true, email: true },
  });

  await auditAdminRequest(request, admin.userId, 'user.create', 'User', user.id, undefined, {
    email: user.email,
    role: 'admin',
  });

  return NextResponse.json({
    success: true,
    email: user.email,
    temporaryPassword: rawPassword,
  });
}
