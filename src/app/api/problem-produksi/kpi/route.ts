import { NextResponse } from 'next/server';
import { problemProduksi } from '@/db/problemProduksi';

export const dynamic = 'force-dynamic';

const EMPTY = {
  total: 0, onProgress: 0, finish: 0,
  thisMonthTotal: 0, lastMonthTotal: 0, monthChangePercent: 0,
};

/** "YYYY-MM" for the given date, in UTC to match the ISO date strings stored. */
function yearMonth(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export async function GET() {
  try {
    const { data, error } = await problemProduksi.database
      .from('problems')
      .select('status, date');

    if (error) throw new Error(error.message);

    const rows = (data ?? []) as { status: string; date: string }[];
    const onProgress = rows.filter((r) => r.status === 'On progress').length;
    const finish = rows.filter((r) => r.status === 'Finish').length;

    const now = new Date();
    const thisYM = yearMonth(now);
    const lastYM = yearMonth(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));

    const thisMonthTotal = rows.filter((r) => typeof r.date === 'string' && r.date.slice(0, 7) === thisYM).length;
    const lastMonthTotal = rows.filter((r) => typeof r.date === 'string' && r.date.slice(0, 7) === lastYM).length;

    const monthChangePercent = lastMonthTotal === 0
      ? (thisMonthTotal > 0 ? 100 : 0)
      : Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 1000) / 10;

    return NextResponse.json(
      { total: rows.length, onProgress, finish, thisMonthTotal, lastMonthTotal, monthChangePercent },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[GET /api/problem-produksi/kpi]', err);
    return NextResponse.json(EMPTY, { status: 500 });
  }
}
