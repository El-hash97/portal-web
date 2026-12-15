import { neon } from '@neondatabase/serverless';

// Separate Neon Postgres owned by the Problem Produksi app — read-only use for
// the dashboard. Server-side only (no NEXT_PUBLIC_ prefix).
// channel_binding is dropped for the same reason as in ./index.ts.
function getUrl(): string {
  const raw = process.env.PP_DATABASE_URL ?? '';
  try {
    const u = new URL(raw.replace(/^postgresql:/, 'postgres:'));
    u.searchParams.delete('channel_binding');
    return u.toString().replace(/^postgres:/, 'postgresql:');
  } catch {
    return raw;
  }
}

// Lazy so a missing env var fails inside the route's try/catch, not at import.
const sql = () => neon(getUrl());

// "date" is cast to text so callers can keep slicing the ISO prefix
// whether the column is date, timestamp or text.
export const problemDateLineStatus = () =>
  sql()`SELECT "date"::text AS date, line, status FROM problems` as unknown as Promise<
    { date: string; line: string; status: string }[]
  >;

export const problemStatusDate = () =>
  sql()`SELECT status, "date"::text AS date FROM problems` as unknown as Promise<
    { status: string; date: string }[]
  >;

export const problemPic = () =>
  sql()`SELECT "picPerbaikan" FROM problems` as unknown as Promise<
    { picPerbaikan: string | null }[]
  >;
