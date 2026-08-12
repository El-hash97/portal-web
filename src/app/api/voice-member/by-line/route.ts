import { NextResponse } from 'next/server';
import { voiceMemberSql } from '@/db/voiceMember';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await voiceMemberSql`
      SELECT line_name, COUNT(*)::int AS total
      FROM voice_members
      GROUP BY line_name
      ORDER BY total DESC
    `;
    const total = rows.reduce((sum, r) => sum + r.total, 0);
    const items = rows.map((r) => ({
      line: r.line_name as string,
      total: r.total as number,
      percent: total > 0 ? Math.round((r.total / total) * 1000) / 10 : 0,
    }));
    return NextResponse.json({ items, total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/voice-member/by-line]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
