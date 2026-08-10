# Dashboard: Henkaten Category Donut + Status Bar

## Purpose

The Henkaten dashboard section currently shows only `HenkatenKpiBar` + `HenkatenByLineChart` (per-line totals). This adds a category breakdown (donut, with percentages) and a status breakdown (Completed / On Progress / Open, derived from `date_start`/`date_finish`), laid out 2:1 exactly like the Problem Produksi section.

## Scope

- New API routes: `/api/henkaten-kpi/by-category`, `/api/henkaten-kpi/by-status`.
- New component `HenkatenSummaryCards.tsx`: category donut card (top) + status horizontal-bar card (bottom), stacked — same shell/pattern as `ProblemProduksiSummaryCards.tsx`.
- `dashboard/page.tsx`: wrap the Henkaten section body in a `grid-cols-1 lg:grid-cols-3 gap-3` grid — `HenkatenByLineChart` in `lg:col-span-2` (unchanged component, just re-parented), `HenkatenSummaryCards` in `lg:col-span-1`.
- Out of scope: changing `HenkatenKpiBar`, `HenkatenByLineChart` internals, or the `/api/henkaten-kpi` / `by-line` routes.

## Data (confirmed live against `henkaten_records`, e-Henkaten DB)

- `category` (text): Machine 41, Material 10, Methode 9, Man 4 — total 64.
- `date_start`/`date_finish` (text, `YYYY-MM-DD`): 17 rows have null/empty `date_finish`.

## Status logic (confirmed with user)

Computed in SQL against `CURRENT_DATE`:
- `date_finish` IS NULL or empty → **Open**
- `date_finish` ≤ today → **Completed**
- `date_finish` > today → **On Progress**

Current live counts: Completed 46, On Progress 1, Open 17.

## Backend

### `src/app/api/henkaten-kpi/by-category/route.ts` (new)
Mirrors `by-line/route.ts`'s shape:
```ts
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await henkatenSql`
      SELECT category, COUNT(*)::int AS total
      FROM henkaten_records
      GROUP BY category
      ORDER BY total DESC
    `;
    const total = rows.reduce((sum, r) => sum + r.total, 0);
    const items = rows.map((r) => ({
      category: r.category,
      total: r.total,
      percent: total > 0 ? Math.round((r.total / total) * 1000) / 10 : 0,
    }));
    return NextResponse.json({ items, total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/by-category]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
```
Response shape: `{ items: { category: string; total: number; percent: number }[]; total: number }`.

### `src/app/api/henkaten-kpi/by-status/route.ts` (new)
```ts
export const dynamic = 'force-dynamic';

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
    const order = ['Completed', 'On Progress', 'Open'] as const;
    const byStatus = Object.fromEntries(rows.map((r) => [r.status, r.total]));
    const total = rows.reduce((sum, r) => sum + r.total, 0);
    const items = order.map((status) => {
      const t = byStatus[status] ?? 0;
      return { status, total: t, percent: total > 0 ? Math.round((t / total) * 1000) / 10 : 0 };
    });
    return NextResponse.json({ items, total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/by-status]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
```
Response shape: `{ items: { status: 'Completed'|'On Progress'|'Open'; total: number; percent: number }[]; total: number }`, always in Completed → On Progress → Open order (present even when a status has 0, so the bar chart's 3 rows and colors stay stable across loads).

Note: `date_finish::date` cast risk — sampled data is consistently `YYYY-MM-DD`; a malformed value would throw and fall into the route's existing catch → 500 → component's `failed` state, same silent-degrade behavior as every other Henkaten route.

## Frontend

### `src/components/HenkatenSummaryCards.tsx` (new)
Client component, structurally a copy of `ProblemProduksiSummaryCards.tsx`'s `StatCard`/`CardHeader` shell, with two cards:

**Card 1 — "Henkaten per Category"** (donut):
- Fetches `by-category`, same `useState`/`failed` pattern as existing components.
- `PieChart`/`Pie`/`Cell` at the same dimensions as the PIC pie (`width={104} height={104}`, `innerRadius={28}` `outerRadius={50}`), `isAnimationActive={false}`.
- New fixed color map keyed by category name (`Machine`, `Material`, `Methode`, `Man` — the 4M categories), added to `chartTheme.ts` as `categoryColor()` alongside `lineColor()`, with the same hash-fallback for unknown categories.
- Legend list to the right of the donut: swatch, category name, percent — same list markup as the PIC card.
- Tooltip: category name, count, percent — same shape as `PicTooltip`.
- GSAP entrance: identical conic-gradient sweep-mask animation (0°→360°, 2.6s, `power2.inOut`) already implemented for the PIC pie, applied via the same `pieWrapRef` pattern.

**Card 2 — "Status Henkaten"** (horizontal bar):
- Fetches `by-status`.
- Recharts `BarChart` `layout="vertical"`, 3 category rows (Completed / On Progress / Open) on the Y-axis, `total` on X-axis, single `Bar` with per-`Cell` fill from `STATUS_COLOR` (`Completed: #10B981`, `On Progress: #F59E0B`, `Open: #6B7280`), `LabelList` showing count at bar end — same visual language as `KaizenStatusChart`'s bars (`GRID_LINE`/`AXIS_LINE`/`tickStyle` from `chartTheme.ts`).
- Fixed compact height (3 rows, not scaled by data count like `KaizenStatusChart`'s per-month rows) — e.g. `ROW_H = 44`, `height = 3 * ROW_H`.
- Tooltip shows status label, count, percent.
- GSAP entrance: `animateHorizontalBars` from `chartAnimate.ts` (already used by `KaizenStatusChart`) via the same `chartRef` + `requestAnimationFrame` + `ScrollTrigger` pattern.

Both cards share `HenkatenSummaryCards`'s loading (skeleton pulse), failed (`"Data tidak tersedia."`), and empty (`"Belum ada data."`) states, matching every other Henkaten/ProblemProduksi component.

### `src/app/dashboard/page.tsx`
Henkaten section body changes from a flat stack to:
```tsx
{apps.henkaten ? (
  <>
    <HenkatenKpiBar />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
      <div className="lg:col-span-2 h-full">
        <HenkatenByLineChart />
      </div>
      <div className="lg:col-span-1">
        <HenkatenSummaryCards />
      </div>
    </div>
  </>
) : (
  <RealtimeOffPlaceholder />
)}
```
Matches the Problem Produksi precedent exactly: the KPI bar stays a full-width strip above the grid; only the chart row becomes 2:1.

## Testing

Manual verification via dev server, same approach as prior Henkaten specs (no automated test suite in this project):
- `/dashboard` → Henkaten section renders 2:1 grid matching Problem Produksi's layout at `lg` breakpoint, stacks to 1 column below it.
- Donut shows 4 categories (Machine/Material/Methode/Man) summing to 100%, sweep animation plays once on scroll into view.
- Status bar shows 3 rows (Completed/On Progress/Open) with correct current counts (46/1/17, will drift as data changes), bars grow left→right on scroll into view.
- Toggle Henkaten realtime off in developer Settings → section shows `RealtimeOffPlaceholder` instead (existing gating, unchanged).
- Simulate `E_HENKATEN` unset/unreachable → both new cards degrade to "Data tidak tersedia." without crashing the page.
