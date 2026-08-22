import { NextResponse } from 'next/server';
import { henkatenSql } from '@/db/henkaten';

export const dynamic = 'force-dynamic';

/**
 * Per line, two-way status split: `finish` mirrors `by-status`'s 'Completed'
 * bucket (date_finish set and not in the future); everything else — open or
 * still in progress — counts as `onProgress`, matching the two categories
 * ("on progress" / "finish") the per-line status donuts show.
 */
export async function GET() {
  try {
    const rows = await henkatenSql`
      SELECT
        line_name,
        COUNT(*) FILTER (
          WHERE date_finish IS NOT NULL AND trim(date_finish) <> '' AND date_finish::date <= CURRENT_DATE
        )::int AS finish,
        COUNT(*) FILTER (
          WHERE date_finish IS NULL OR trim(date_finish) = '' OR date_finish::date > CURRENT_DATE
        )::int AS "onProgress",
        COUNT(*)::int AS total
      FROM henkaten_records
      GROUP BY line_name
      ORDER BY total DESC
    `;
    return NextResponse.json(rows, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/by-line-status]', err);
    return NextResponse.json([], { status: 500 });
  }
}
