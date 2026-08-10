import { NextResponse } from 'next/server';
import { kaizenSupabase } from '@/db/kaizen';

export const dynamic = 'force-dynamic';

interface KaizenRow {
  date: string;
  status: string;
}

export async function GET() {
  try {
    const { data, error } = await kaizenSupabase
      .from('kaizen_entries')
      .select('date, status');

    if (error) throw new Error(error.message);

    const rows = (data ?? []) as KaizenRow[];
    const total = rows.length;
    const finish = rows.filter((r) => r.status === 'Finish').length;
    const finishPercent = total > 0 ? Math.round((finish / total) * 1000) / 10 : 0;

    const now = new Date();
    const currentYear = String(now.getFullYear());
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const monthPrefix = `${currentYear}-${currentMonth}`;

    const thisMonth = rows.filter(
      (r) => typeof r.date === 'string' && r.date.startsWith(monthPrefix),
    );
    const thisMonthTotal = thisMonth.length;
    const thisMonthFinish = thisMonth.filter((r) => r.status === 'Finish').length;
    const thisMonthOnProgress = thisMonthTotal - thisMonthFinish;
    const thisMonthFinishPercent =
      thisMonthTotal > 0
        ? Math.round((thisMonthFinish / thisMonthTotal) * 1000) / 10
        : 0;

    return NextResponse.json(
      {
        total,
        finish,
        finishPercent,
        thisMonthTotal,
        thisMonthOnProgress,
        thisMonthFinish,
        thisMonthFinishPercent,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[GET /api/kaizen/summary]', err);
    return NextResponse.json(
      {
        total: 0,
        finish: 0,
        finishPercent: 0,
        thisMonthTotal: 0,
        thisMonthOnProgress: 0,
        thisMonthFinish: 0,
        thisMonthFinishPercent: 0,
      },
      { status: 500 },
    );
  }
}
