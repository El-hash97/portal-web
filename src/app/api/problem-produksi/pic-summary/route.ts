import { NextResponse } from 'next/server';
import { problemProduksi } from '@/db/problemProduksi';

export const dynamic = 'force-dynamic';

const UNKNOWN_PIC = 'Tidak diketahui';

export async function GET() {
  try {
    const { data, error } = await problemProduksi.database
      .from('problems')
      .select('picPerbaikan');

    if (error) throw new Error(error.message);

    const rows = (data ?? []) as { picPerbaikan: string | null }[];
    const total = rows.length;

    const counts = new Map<string, number>();
    for (const row of rows) {
      const pic = row.picPerbaikan?.trim() || UNKNOWN_PIC;
      counts.set(pic, (counts.get(pic) ?? 0) + 1);
    }

    const items = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([pic, count]) => ({
        pic,
        count,
        percent: total === 0 ? 0 : Math.round((count / total) * 1000) / 10,
      }));

    return NextResponse.json(
      { items, total },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[GET /api/problem-produksi/pic-summary]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
