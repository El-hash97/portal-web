# Dashboard: Voice Member By-Line Donut + Active Accounts Stat

## Purpose

The Voice Member dashboard section currently shows only `VoiceMemberPodium` (top 3) and `VoiceMemberTable` (rest of the ranking), both full-width. This adds a by-line breakdown (donut, with percentages) and an "active accounts" number stat, laid out 2:1 next to the ranking table — same pattern as Problem Produksi / Henkaten.

## Scope

- New API routes: `/api/voice-member/by-line`, `/api/voice-member/active-accounts`.
- New component `VoiceMemberSummaryCards.tsx`: by-line donut card (top) + active-accounts number card (bottom), stacked — same shell/pattern as `ProblemProduksiSummaryCards.tsx`.
- `dashboard/page.tsx`: `VoiceMemberPodium` stays full-width, unchanged. Wrap `VoiceMemberTable` in a `grid-cols-1 lg:grid-cols-3 gap-3` grid — `VoiceMemberTable` in `lg:col-span-2`, `VoiceMemberSummaryCards` in `lg:col-span-1`.
- Out of scope: changing `VoiceMemberPodium`/`VoiceMemberTable` internals, the `/api/voice-member/top-senders` or `/kpi` routes, or the Voice Member app's own "Aktivasi" admin menu (lives in a separate app; this only reads `member_accounts`).

## Data (confirmed live against Voice Member Supabase — separate DB, read-only)

- `voice_members.line_name` (text): Mould-RCS 39, Finishing 7, Core Making 6 — total 52. Values match the existing `lineColor()` keys in `chartTheme.ts`, so no new color map is needed.
- `member_accounts` (27 rows: 26 `role='member'`, 1 `role='admin'`). No explicit activation-status column — per user confirmation, "sudah aktivasi" means the account row exists in `member_accounts` (activation itself is a workflow in the separate Voice Member app's admin "Aktivasi" menu, out of scope here).
- Matching senders to accounts: exact `member_accounts.nama = voice_members.member_name`, same join used by `top-senders/route.ts`. Currently 16 of 17 distinct sender names match (one name differs only by case and won't match — pre-existing behavior, not something this feature fixes).

## "Active accounts" definition (confirmed with user)

- **Active** = a `member_accounts` row with `role = 'member'` whose `nama` matches at least one `voice_members.member_name` (exact match, `EXISTS` against `voice_members`).
- **Percent** = active ÷ total `member_accounts` rows with `role = 'member'` (admin excluded from both numerator and denominator).
- Rendered as a number stat card (big number + percent line), **not** a pie/donut, per explicit user direction.
- Current live values: 16 active / 26 total member accounts → 61.5%.

## Backend

### `src/app/api/voice-member/by-line/route.ts` (new)
Mirrors `henkaten-kpi/by-category/route.ts`'s shape:
```ts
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
```
Response shape: `{ items: { line: string; total: number; percent: number }[]; total: number }`.

### `src/app/api/voice-member/active-accounts/route.ts` (new)
```ts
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
```
Response shape: `{ active: number; total: number; percent: number }`.

## Frontend

### `src/components/VoiceMemberSummaryCards.tsx` (new)
Client component, structurally a copy of `ProblemProduksiSummaryCards.tsx`'s `StatCard`/`CardHeader` shell, with two cards:

**Card 1 — "Pengirim per Line"** (donut):
- Fetches `by-line`, same `useState`/`failed` pattern as existing components.
- `PieChart`/`Pie`/`Cell` at the same dimensions as the Henkaten category pie (`width={104} height={104}`, `innerRadius={28}` `outerRadius={50}`), `isAnimationActive={false}`.
- Colors via the existing `lineColor()` from `chartTheme.ts` (no new color map — line names already match).
- Legend list to the right of the donut: swatch, line name, percent — same list markup as the category/PIC cards.
- Tooltip: line name, count, percent — same shape as `CategoryTooltip`.
- GSAP entrance: shared `animatePieSweep()` from `chartAnimate.ts` via the same `pieWrapRef` pattern used by `HenkatenSummaryCards`.

**Card 2 — "Pengguna Aktif"** (number stat, not a chart):
- Fetches `active-accounts`.
- Big number (`AnimatedNumber`) = `active`, styled like the "Problem Bulan Ini" card's number.
- Subtitle line: `dari {total} akun terdaftar`.
- Percent line below, using a static icon (`Users`/`UserCheck`, no up/down semantics — this isn't a period-over-period comparison) + `{percent}% akun aktif mengirim`.

Both cards share the loading (skeleton pulse), failed (`"Data tidak tersedia."`), and empty (`"Belum ada data."`, donut card only) states, matching every other summary-card component.

### `src/app/dashboard/page.tsx`
Voice Member section body changes from a flat stack to:
```tsx
{apps.voiceMember ? (
  <>
    <VoiceMemberPodium />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className="lg:col-span-2 h-full">
        <VoiceMemberTable />
      </div>
      <div className="lg:col-span-1">
        <VoiceMemberSummaryCards />
      </div>
    </div>
  </>
) : (
  <RealtimeOffPlaceholder />
)}
```
Matches the Problem Produksi / Henkaten precedent exactly: the podium stays a full-width block above the grid; only the table row becomes 2:1. `VoiceMemberTable` keeps its own `mt-3`, so no extra spacing changes needed there.

## Testing

Manual verification via dev server, same approach as prior specs (no automated test suite in this project):
- `/dashboard` → Voice Member section renders 2:1 grid (table + summary cards) matching Problem Produksi/Henkaten layout at `lg` breakpoint, stacks to 1 column below it. Podium unaffected.
- Donut shows 3 lines (Mould-RCS/Finishing/Core Making) summing to 100%, colored consistently with any other line-colored chart, sweep animation plays once on scroll into view.
- Active-accounts card shows current live count/percent (16/26 → 61.5%, will drift as data changes).
- Toggle Voice Member realtime off in developer Settings → section shows `RealtimeOffPlaceholder` instead (existing gating, unchanged).
- Simulate `VOICE_MEMBER_SUPABASE` unset/unreachable → both new cards degrade to "Data tidak tersedia." without crashing the page.
