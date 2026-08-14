import { NextResponse } from 'next/server';
import { voiceMemberSql } from '@/db/voiceMember';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await voiceMemberSql`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (
          WHERE EXISTS (
            SELECT 1 FROM voice_members vm WHERE vm.member_name = ma.nama
          )
        )::int AS active
      FROM member_accounts ma
      WHERE ma.role = 'member'
    `;
    const total = rows[0]?.total ?? 0;
    const active = rows[0]?.active ?? 0;
    const percent = total > 0 ? Math.round((active / total) * 1000) / 10 : 0;
    return NextResponse.json({ active, total, percent }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/voice-member/active-accounts]', err);
    return NextResponse.json({ active: 0, total: 0, percent: 0 }, { status: 500 });
  }
}
