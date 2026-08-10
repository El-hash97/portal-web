import { NextResponse } from 'next/server';
import { henkatenSql } from '@/db/henkaten';

export const dynamic = 'force-dynamic';

const STATUS_ORDER = ['Completed', 'On Progress', 'Open'] as const;

export async function GET() {
  try {
    const rows = await henkatenSql`
      SELECT
        CASE
          WHEN date_finish IS NULL OR trim(date_finish) = '' THEN 'Open'
          WHEN date_finish::date <= CURRENT_DATE THEN 'Completed'
          ELSE 'On Progress'
        END AS status,
        COUNT(*)::int AS total
      FROM henkaten_records
      GROUP BY status
    `;
    const byStatus = Object.fromEntries(rows.map((r) => [r.status as string, r.total as number]));
    const total = rows.reduce((sum, r) => sum + (r.total as number), 0);
    const items = STATUS_ORDER.map((status) => {
      const t = byStatus[status] ?? 0;
      return { status, total: t, percent: total > 0 ? Math.round((t / total) * 1000) / 10 : 0 };
    });
    return NextResponse.json({ items, total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/by-status]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
