import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth-session';

function allowedOrigins(request: NextRequest): Set<string> {
  const origins = new Set<string>([request.nextUrl.origin]);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (host) {
    const proto =
      request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
      request.nextUrl.protocol.replace(':', '');
    origins.add(`${proto}://${host}`);
    origins.add(`https://${host}`);
    origins.add(`http://${host}`);
  }
  return origins;
}

/**
 * Session guard for routes used by more than one role (staff, student, teacher).
 * Mutations must come from the same origin, matching the admin guard.
 */
export async function requireUserFromRequest(request: NextRequest) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    const source = request.headers.get('origin') ?? request.headers.get('referer');
    if (!source) {
      return { ok: false as const, response: NextResponse.json({ error: 'A same-origin request is required' }, { status: 403 }) };
    }
    let sourceOrigin: string;
    try {
      sourceOrigin = new URL(source).origin;
    } catch {
      return { ok: false as const, response: NextResponse.json({ error: 'A valid same-origin request is required' }, { status: 403 }) };
    }
    if (!allowedOrigins(request).has(sourceOrigin)) {
      return { ok: false as const, response: NextResponse.json({ error: 'A same-origin request is required' }, { status: 403 }) };
    }
  }

  const session = getSessionFromRequest(request);
  if (!session) {
    return { ok: false as const, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true, isActive: true, firstName: true, lastName: true },
  });

  if (!user?.isActive) {
    return { ok: false as const, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { ok: true as const, user };
}

export function displayName(user: { firstName: string; lastName: string }) {
  return `${user.firstName} ${user.lastName}`.trim();
}
