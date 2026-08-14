import { NextResponse } from 'next/server';
import { kaizenSupabase } from '@/db/kaizen';

export const dynamic = 'force-dynamic';

interface CategoryItem {
  category: string;
  count: number;
  percent: number;
}

export async function GET() {
  try {
    const { data, error } = await kaizenSupabase
      .from('kaizen_entries')
      .select('category');

    if (error) throw new Error(error.message);

    const rows = (data ?? []) as { category: string }[];
    const total = rows.length;

    const counts = new Map<string, number>();
    for (const row of rows) {
      const cat = row.category || 'Lainnya';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }

    const items: CategoryItem[] = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({
        category,
        count,
        percent: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      }));

    return NextResponse.json(
      { items, total },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[GET /api/kaizen/by-category]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
