import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { neonSql } from '@/db';
import { ADMIN_SESSION_COOKIE, isDeveloperSession } from '@/lib/admin-session';

export const dynamic = 'force-dynamic';

// Each dashboard app gets its own on/off row in `settings`, so an admin can
// silence one app's live data without affecting the others. A missing row
// defaults to enabled (fresh install / never toggled = everything live).
const APP_KEYS = ['problemProduksi', 'henkaten', 'voiceMember', 'kaizenOrder'] as const;
type AppKey = (typeof APP_KEYS)[number];

const SETTING_KEY: Record<AppKey, string> = {
  problemProduksi: 'dashboard_realtime_problem_produksi',
  henkaten: 'dashboard_realtime_henkaten',
  voiceMember: 'dashboard_realtime_voice_member',
  kaizenOrder: 'dashboard_realtime_kaizen_order',
};

// This is an app-wide "Pengaturan" control (AdminPanel's Pengaturan tab) —
// requires the full developer role, not just any admin session, so a
// notification-scoped login can't flip it via a direct API call.
async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  return isDeveloperSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}

async function readApps(): Promise<Record<AppKey, boolean>> {
  const rows = await neonSql`SELECT key, value FROM settings WHERE key LIKE 'dashboard_realtime_%'`;
  const byKey = new Map(rows.map((r) => [r.key as string, r.value as string]));
  return Object.fromEntries(
    APP_KEYS.map((k) => [k, byKey.get(SETTING_KEY[k]) !== 'false']),
  ) as Record<AppKey, boolean>;
}

export async function GET() {
  try {
    const apps = await readApps();
    return NextResponse.json({ apps }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/settings/realtime]', err);
    const allEnabled = Object.fromEntries(APP_KEYS.map((k) => [k, true])) as Record<AppKey, boolean>;
    return NextResponse.json({ apps: allEnabled }, { headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(request: Request) {
  if (!await isAdminRequest()) {
    return NextResponse.json({ error: 'Akses admin diperlukan' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const patch = (body?.apps ?? {}) as Partial<Record<AppKey, boolean>>;
    const updates = APP_KEYS.filter((k) => typeof patch[k] === 'boolean');

    if (updates.length === 0) {
      return NextResponse.json({ error: 'Tidak ada perubahan yang dikirim' }, { status: 400 });
    }

    for (const key of updates) {
      const value = patch[key] ? 'true' : 'false';
      await neonSql`
        INSERT INTO settings (key, value)
        VALUES (${SETTING_KEY[key]}, ${value})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `;
    }

    const apps = await readApps();
    return NextResponse.json({ apps });
  } catch (err) {
    console.error('[POST /api/settings/realtime]', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan' }, { status: 500 });
  }
}
