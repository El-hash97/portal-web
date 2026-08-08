import { NextResponse } from 'next/server';
import { voiceMemberSql } from '@/db/voiceMember';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await voiceMemberSql`
      SELECT COUNT(*)::int AS total FROM voice_members
    `;
    const total = rows[0]?.total ?? 0;
    return NextResponse.json({ total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/voice-member/kpi]', err);
    return NextResponse.json({ total: 0 }, { status: 500 });
  }
}
