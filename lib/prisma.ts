import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

/**
 * Supabase publishes two pooler ports:
 * - 6543 = transaction pooler, made for app queries.
 * - 5432 = session pooler, which allows only a few clients.
 *
 * Serverless traffic on 5432 fills the pool and every query then fails with
 * EMAXCONNSESSION. When DATABASE_URL still points at the session pooler, move
 * it to the transaction pooler here, so a stale environment value cannot take
 * the app down. Migrations keep using DIRECT_URL.
 */
export function poolerSafeDatabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }

  const host = url.hostname.toLowerCase();
  const isSupabasePooler = host.includes('pooler.supabase.com') || host.includes('pooler.supabase.co');
  if (!isSupabasePooler) return raw;

  if (url.port === '5432') url.port = '6543';
  if (url.port !== '6543') return raw;

  // Prisma needs transaction-pooling mode, one connection per instance and SSL.
  if (!url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
  if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '1');
  if (!url.searchParams.has('sslmode')) url.searchParams.set('sslmode', 'require');

  return url.toString();
}

const databaseUrl = poolerSafeDatabaseUrl(process.env.DATABASE_URL);
const adjustedDatabaseUrl = Boolean(databaseUrl) && databaseUrl !== process.env.DATABASE_URL;

if (adjustedDatabaseUrl && process.env.NODE_ENV !== 'test') {
  console.warn(
    'DATABASE_URL was adjusted for the Supabase transaction pooler (port 6543). Update the environment value to include port 6543, pgbouncer=true, connection_limit=1 and sslmode=require to remove this rewrite.',
  );
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    ...(databaseUrl ? { datasourceUrl: databaseUrl } : {}),
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
