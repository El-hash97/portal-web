# Dashboard: Henkaten Category Donut + Status Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a category donut chart (with percentages) and a status horizontal-bar chart (Completed / On Progress / Open, derived from `date_start`/`date_finish`) to the Henkaten dashboard section, laid out 2:1 like the Problem Produksi section, with GSAP entrance animations.

**Architecture:** Two new read-only API routes group `henkaten_records` by `category` and by a SQL-computed status, using the existing `henkatenSql` connection. A new client component `HenkatenSummaryCards` fetches both and renders two stacked cards (donut, then horizontal bar) reusing the exact visual/animation patterns already in `ProblemProduksiSummaryCards` (conic-gradient GSAP sweep for the donut) and `KaizenStatusChart`/`chartAnimate.ts` (`animateHorizontalBars` for the bar). `dashboard/page.tsx`'s Henkaten section is re-wrapped in the same `grid-cols-1 lg:grid-cols-3` grid already used by the Problem Produksi section.

**Tech Stack:** Next.js (App Router) client components, `recharts`, `gsap` (core + ScrollTrigger, already registered in `src/lib/chartAnimate.ts`), `postgres` (via existing `henkatenSql`), Tailwind CSS, `lucide-react`. No new dependencies.

## Global Constraints

- No new npm dependencies — reuse existing `recharts`, `gsap`, `lucide-react`.
- Do not modify `HenkatenKpiBar.tsx`, `HenkatenByLineChart.tsx`, `/api/henkaten-kpi/route.ts`, or `/api/henkaten-kpi/by-line/route.ts` — all reused as-is.
- Status is computed in SQL against `CURRENT_DATE`: `date_finish` NULL/empty → `Open`; `date_finish` ≤ today → `Completed`; `date_finish` > today → `On Progress`. Confirmed with user.
- `/api/henkaten-kpi/by-status` always returns all 3 statuses in fixed order `Completed, On Progress, Open` (even when a count is 0), so the bar chart's rows/colors stay stable across loads.
- Failure/loading/empty states must match `ProblemProduksiSummaryCards`' pattern exactly: `failed` → `"Data tidak tersedia."` text (not a silent `return null`); no data yet → skeleton pulse; empty result → `"Belum ada data."`.
- No automated test suite exists in this project (no Jest/Vitest/Playwright config). Verification is manual: `tsc --noEmit`, `eslint`, and a live dev-server check via curl/browser.

---

### Task 1: Category totals API route

**Files:**
- Create: `src/app/api/henkaten-kpi/by-category/route.ts`

**Interfaces:**
- Consumes: `henkatenSql` from `@/db/henkaten` (existing export, unchanged).
- Produces: `GET /api/henkaten-kpi/by-category` returning JSON `{ items: { category: string; total: number; percent: number }[]; total: number }`, `items` sorted by `total` descending, `Cache-Control: no-store`. On error, returns `{ items: [], total: 0 }` with HTTP 500.

- [ ] **Step 1: Write the route**

```ts
import { NextResponse } from 'next/server';
import { henkatenSql } from '@/db/henkaten';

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
      category: r.category as string,
      total: r.total as number,
      percent: total > 0 ? Math.round((r.total / total) * 1000) / 10 : 0,
    }));
    return NextResponse.json({ items, total }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[GET /api/henkaten-kpi/by-category]', err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/app/api/henkaten-kpi/by-category/route.ts`

- [ ] **Step 3: Start the dev server and verify the endpoint live**

Run (background): `npm run dev`
Then: `curl -s http://localhost:3000/api/henkaten-kpi/by-category`
Expected: `{"items":[{"category":"Machine","total":41,"percent":64.1}, ...],"total":64}` (exact numbers depend on current live data; percentages sum to ~100).

- [ ] **Step 4: Commit**

```bash
git add src/app/api/henkaten-kpi/by-category/route.ts
git commit -m "feat: add henkaten by-category totals API route"
```

---

### Task 2: Status totals API route

**Files:**
- Create: `src/app/api/henkaten-kpi/by-status/route.ts`

**Interfaces:**
- Consumes: `henkatenSql` from `@/db/henkaten` (existing export, unchanged).
- Produces: `GET /api/henkaten-kpi/by-status` returning JSON `{ items: { status: 'Completed'|'On Progress'|'Open'; total: number; percent: number }[]; total: number }`, `items` always all 3 statuses in fixed order `Completed, On Progress, Open`, `Cache-Control: no-store`. On error, returns `{ items: [], total: 0 }` with HTTP 500.

- [ ] **Step 1: Write the route**

```ts
import { NextResponse } from 'next/server';
import { henkatenSql } from '@/db/henkaten';

export const dynamic = 'force-dynamic';

const STATUS_ORDER = ['Completed', 'On Progress', 'Open'] as const;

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
    const byStatus = Object.fromEntries(rows.map((r) => [r.status as string, r.total as number]));
    const total = rows.reduce((sum, r) => sum + (r.total as number), 0);
    const items = STATUS_ORDER.map((status) => {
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

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/app/api/henkaten-kpi/by-status/route.ts`

- [ ] **Step 3: Start the dev server and verify the endpoint live**

Run (background, if not already running): `npm run dev`
Then: `curl -s http://localhost:3000/api/henkaten-kpi/by-status`
Expected: `{"items":[{"status":"Completed","total":46,"percent":71.9},{"status":"On Progress","total":1,"percent":1.6},{"status":"Open","total":17,"percent":26.6}],"total":64}` (exact numbers depend on current live data and today's date — confirm `Open` count matches rows with null/empty `date_finish`).

- [ ] **Step 4: Commit**

```bash
git add src/app/api/henkaten-kpi/by-status/route.ts
git commit -m "feat: add henkaten by-status totals API route"
```

---

### Task 3: categoryColor() theme helper + HenkatenSummaryCards component

**Files:**
- Modify: `src/lib/chartTheme.ts`
- Create: `src/components/HenkatenSummaryCards.tsx`

**Interfaces:**
- Consumes: `GET /api/henkaten-kpi/by-category` (Task 1), `GET /api/henkaten-kpi/by-status` (Task 2); `CARD_BORDER`, `TEXT_PRIMARY`, `TEXT_MUTED`, `AXIS_LINE`, `GRID_LINE`, `tickStyle` from `@/lib/chartTheme` (existing); `animateHorizontalBars` from `@/lib/chartAnimate` (existing).
- Produces: `export function categoryColor(name: string): string` from `@/lib/chartTheme` (new, alongside existing `lineColor`). `export function HenkatenSummaryCards()` — a self-contained client component with no props, consumed by Task 4.

- [ ] **Step 1: Add `categoryColor()` to `chartTheme.ts`**

Append to the end of `src/lib/chartTheme.ts` (after the existing `lineColor` function):

```ts

/**
 * Fixed colors per henkaten root-cause category (4M) so each category reads
 * the same across every chart. Keyed by the exact `category` values stored
 * in `henkaten_records`.
 */
const CATEGORY_COLORS: Record<string, string> = {
  Machine: "#3B82F6",
  Material: "#F59E0B",
  Methode: "#A855F7",
  Man: "#10B981",
};

/** Stable color for a henkaten category, including ones not yet in CATEGORY_COLORS. */
export function categoryColor(name: string): string {
  const known = CATEGORY_COLORS[name];
  if (known) return known;

  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}
```

- [ ] **Step 2: Write `HenkatenSummaryCards.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { PieChart as PieChartIcon, BarChart3 } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import type { RenderableText } from 'recharts';
import { gsap } from 'gsap';
import {
  CARD_BORDER,
  TEXT_PRIMARY,
  TEXT_MUTED,
  AXIS_LINE,
  GRID_LINE,
  tickStyle,
  categoryColor,
} from '@/lib/chartTheme';
import { animateHorizontalBars } from '@/lib/chartAnimate';

interface CategoryItem {
  category: string;
  total: number;
  percent: number;
}

interface CategoryResponse {
  items: CategoryItem[];
  total: number;
}

type StatusName = 'Completed' | 'On Progress' | 'Open';

interface StatusItem {
  status: StatusName;
  total: number;
  percent: number;
}

interface StatusResponse {
  items: StatusItem[];
  total: number;
}

const STATUS_COLOR: Record<StatusName, string> = {
  Completed: '#10B981',
  'On Progress': '#F59E0B',
  Open: '#6B7280',
};

const STATUS_CHART_H = 168;

/** Shared shell for the two stacked cards, matching ProblemProduksiSummaryCards. */
function StatCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-data rounded-xl px-3.5 py-3" style={{ border: `1px solid ${CARD_BORDER}` }}>
      {children}
    </div>
  );
}

function CardHeader({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span style={{ color: TEXT_MUTED }}>{icon}</span>
      <span className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-widest" style={{ color: TEXT_MUTED }}>
        {label}
      </span>
    </div>
  );
}

function CategoryTooltip({ active, payload }: { active?: boolean; payload?: { payload: CategoryItem }[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="font-data rounded-lg px-3 py-2" style={{ background: '#0a152e', border: `1px solid ${CARD_BORDER}` }}>
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>{item.category}</div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>{item.total} henkaten · {item.percent}%</div>
    </div>
  );
}

function StatusTooltip({ active, payload }: { active?: boolean; payload?: { payload: StatusItem }[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="font-data rounded-lg px-3 py-2" style={{ background: '#0a152e', border: `1px solid ${CARD_BORDER}` }}>
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>{item.status}</div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>{item.total} henkaten · {item.percent}%</div>
    </div>
  );
}

/** Blank instead of a literal 0, matching KaizenStatusChart's label formatting. */
const hideZero = (value: RenderableText): RenderableText => (Number(value) > 0 ? value : '');

export function HenkatenSummaryCards() {
  const [category, setCategory] = useState<CategoryResponse | null>(null);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [failedCategory, setFailedCategory] = useState(false);
  const [failedStatus, setFailedStatus] = useState(false);
  const pieWrapRef = useRef<HTMLDivElement>(null);
  const statusChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/henkaten-kpi/by-category')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: CategoryResponse) => setCategory(d))
      .catch(() => setFailedCategory(true));

    fetch('/api/henkaten-kpi/by-status')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: StatusResponse) => setStatus(d))
      .catch(() => setFailedStatus(true));
  }, []);

  // Same conic-gradient sweep-mask reveal as ProblemProduksiSummaryCards' PIC pie:
  // a mask sweeps clockwise from 0deg to 360deg, revealing the ring from
  // nothing to fully drawn.
  useEffect(() => {
    const el = pieWrapRef.current;
    if (!el || !category || category.items.length === 0) return;

    const sweep = { angle: 0 };
    const tween = gsap.to(sweep, {
      angle: 360,
      duration: 2.6,
      ease: 'power2.inOut',
      onUpdate: () => {
        const mask = `conic-gradient(from -90deg, #000 ${sweep.angle}deg, transparent ${sweep.angle}deg)`;
        el.style.maskImage = mask;
        el.style.webkitMaskImage = mask;
      },
    });

    return () => {
      tween.kill();
      el.style.maskImage = '';
      el.style.webkitMaskImage = '';
    };
  }, [category]);

  useEffect(() => {
    if (!status || status.items.every((item) => item.total === 0) || !statusChartRef.current) return;
    const container = statusChartRef.current;
    const frame = requestAnimationFrame(() => animateHorizontalBars(container));
    return () => cancelAnimationFrame(frame);
  }, [status]);

  return (
    <div className="flex flex-col gap-2.5 mt-3 h-full">
      {/* Card 1 — Henkaten per Category donut */}
      <StatCard>
        <CardHeader icon={<PieChartIcon size={14} />} label="Henkaten per Category" />
        {failedCategory ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Data tidak tersedia.</p>
        ) : !category ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-24 h-24 rounded-full animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
          </div>
        ) : category.items.length === 0 ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Belum ada data.</p>
        ) : (
          <div className="flex items-center gap-4">
            <div ref={pieWrapRef} style={{ transformOrigin: '50% 50%' }}>
              <PieChart width={104} height={104}>
                <Pie
                  data={category.items}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={50}
                  paddingAngle={category.items.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                >
                  {category.items.map((item) => (
                    <Cell key={item.category} fill={categoryColor(item.category)} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CategoryTooltip />} />
              </PieChart>
            </div>

            <ul className="flex-1 min-w-0 flex flex-col gap-1.5">
              {category.items.map((item) => (
                <li key={item.category} className="flex items-center gap-1.5 text-[11px] min-w-0">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: categoryColor(item.category) }} />
                  <span className="truncate" style={{ color: TEXT_MUTED }}>{item.category}</span>
                  <span className="ml-auto font-bold shrink-0" style={{ color: TEXT_PRIMARY }}>{item.percent}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </StatCard>

      {/* Card 2 — Status Henkaten horizontal bar */}
      <StatCard>
        <CardHeader icon={<BarChart3 size={14} />} label="Status Henkaten" />
        {failedStatus ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Data tidak tersedia.</p>
        ) : !status ? (
          <div className="flex flex-col justify-center gap-3" style={{ height: STATUS_CHART_H }}>
            {[0.7, 0.45, 0.9].map((ratio, i) => (
              <div
                key={i}
                className="h-4 rounded-r-md animate-pulse"
                style={{ width: `${Math.round(ratio * 100)}%`, background: 'rgba(217,226,255,0.10)' }}
              />
            ))}
          </div>
        ) : status.items.every((item) => item.total === 0) ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Belum ada data.</p>
        ) : (
          <div ref={statusChartRef} style={{ height: STATUS_CHART_H }} role="img" aria-label={`Status henkaten: ${status.items.map((i) => `${i.status} ${i.total}`).join(', ')}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={status.items} layout="vertical" margin={{ top: 4, right: 28, left: 0, bottom: 4 }}>
                <CartesianGrid stroke={GRID_LINE} strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={{ stroke: AXIS_LINE }}
                  tickLine={{ stroke: AXIS_LINE }}
                  tick={tickStyle}
                />
                <YAxis
                  type="category"
                  dataKey="status"
                  width={78}
                  axisLine={{ stroke: AXIS_LINE }}
                  tickLine={{ stroke: AXIS_LINE }}
                  tick={tickStyle}
                />
                <Tooltip cursor={{ fill: 'rgba(217,226,255,0.06)' }} content={<StatusTooltip />} />
                <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={22} isAnimationActive={false}>
                  {status.items.map((item) => (
                    <Cell key={item.status} fill={STATUS_COLOR[item.status]} />
                  ))}
                  <LabelList
                    dataKey="total"
                    position="right"
                    formatter={hideZero}
                    style={{ fill: TEXT_PRIMARY, fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-data)' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </StatCard>
    </div>
  );
}
```

- [ ] **Step 3: Typecheck and lint**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/lib/chartTheme.ts` or `src/components/HenkatenSummaryCards.tsx`

Run: `npx eslint src/lib/chartTheme.ts src/components/HenkatenSummaryCards.tsx`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add src/lib/chartTheme.ts src/components/HenkatenSummaryCards.tsx
git commit -m "feat: add HenkatenSummaryCards (category donut + status bar)"
```

---

### Task 4: Wire into dashboard page as 2:1 grid

**Files:**
- Modify: `src/app/dashboard/page.tsx:6` (import block), `src/app/dashboard/page.tsx:64-76` (Henkaten `DashboardAppSection` body)

**Interfaces:**
- Consumes: `HenkatenSummaryCards` (Task 3, `@/components/HenkatenSummaryCards`), `HenkatenByLineChart`/`HenkatenKpiBar` (existing, unchanged).
- Produces: the Henkaten section on `/dashboard` renders a `grid-cols-1 lg:grid-cols-3` layout identical in structure to the Problem Produksi section above it.

- [ ] **Step 1: Add the import**

In `src/app/dashboard/page.tsx`, after line 6 (`import { HenkatenByLineChart } from '@/components/HenkatenByLineChart';`), add:

```tsx
import { HenkatenSummaryCards } from '@/components/HenkatenSummaryCards';
```

- [ ] **Step 2: Re-wrap the Henkaten section body**

Replace this block (current lines 64–76):

```tsx
        <DashboardAppSection
          name="Henkaten"
          blurb="Data diambil langsung dari aplikasi e-Henkaten — Change Point Management."
        >
          {apps.henkaten ? (
            <>
              <HenkatenKpiBar />
              <HenkatenByLineChart />
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>
```

with:

```tsx
        <DashboardAppSection
          name="Henkaten"
          blurb="Data diambil langsung dari aplikasi e-Henkaten — Change Point Management."
        >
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
        </DashboardAppSection>
```

- [ ] **Step 3: Typecheck and lint**

Run: `npx tsc --noEmit`
Expected: no errors

Run: `npx eslint src/app/dashboard/page.tsx`
Expected: no errors

- [ ] **Step 4: Manual browser verification**

Run (background, if not already running): `npm run dev`
Then, in a browser (or via the project's browser-preview tooling):
1. Load `http://localhost:3000/dashboard`, scroll to the "Henkaten" section.
2. Confirm the section is now 2:1 at desktop width: `HenkatenByLineChart` on the left (wider), the new donut + status cards stacked on the right (narrower) — matching the Problem Produksi section's proportions directly above it.
3. Confirm the donut shows 4 slices (Machine/Material/Methode/Man) with percentages next to each in the legend, summing to 100%, and that it sweeps into view (empty ring → full ring) once scrolled into the viewport — not an instant snap.
4. Confirm the status bar shows 3 rows (Completed, On Progress, Open) with counts, and that each bar grows left→right once scrolled into view.
5. Resize the browser below the `lg` breakpoint and confirm the section stacks to a single column (line chart, then the two new cards, in that order).
6. In developer Settings, toggle Henkaten realtime off, reload `/dashboard`, confirm the entire Henkaten section (including the new cards) is replaced by `RealtimeOffPlaceholder` — no partial/broken render.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx
git commit -m "feat: lay out Henkaten dashboard section 2:1 with category/status cards"
```

---

## Self-Review Notes

- **Spec coverage:** Category donut with percentages (Task 1 + Task 3 Card 1), status horizontal bar with Completed/On Progress/Open derived from `date_start`/`date_finish` with the confirmed SQL boundary (Task 2), 2:1 layout matching Problem Produksi (Task 4), GSAP animation on both new charts (Task 3 — conic sweep for donut, `animateHorizontalBars` for status bar) — all spec sections covered.
- **Placeholder scan:** No TBDs; every step contains literal code or an exact manual-check description.
- **Type consistency:** `CategoryItem { category, total, percent }` (Task 3) matches Task 1's route output shape exactly. `StatusItem { status: StatusName, total, percent }` (Task 3) matches Task 2's route output shape and its fixed `STATUS_ORDER` exactly. `categoryColor()` (Task 3 Step 1) is imported and called with the same signature (`(name: string) => string`) it's defined with, mirroring the existing `lineColor()` convention in the same file. `HenkatenSummaryCards` is a named export consumed by name in Task 4, matching every other dashboard component's export convention.
