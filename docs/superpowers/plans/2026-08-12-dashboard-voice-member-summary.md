# Dashboard: Voice Member By-Line Donut + Active Accounts Stat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a by-line donut chart (with percentages) and an "active accounts" number stat to the Voice Member dashboard section, laid out 2:1 next to the ranking table, matching the Problem Produksi / Henkaten sections.

**Architecture:** Two new read-only API routes query the existing `voiceMemberSql` connection: one groups `voice_members` by `line_name`, the other counts `member_accounts` rows (role `member`) that have sent at least one voice member. A new client component `VoiceMemberSummaryCards` fetches both and renders two stacked cards — donut (reusing the existing `lineColor()` palette and the shared `animatePieSweep()` GSAP helper) and a plain number stat (reusing `AnimatedNumber`, no chart). `dashboard/page.tsx`'s Voice Member section wraps `VoiceMemberTable` + the new component in the same `grid-cols-1 lg:grid-cols-3` grid already used by Problem Produksi/Henkaten; `VoiceMemberPodium` stays outside the grid, full-width, unchanged.

**Tech Stack:** Next.js (App Router) client components, `recharts`, `gsap` (core + ScrollTrigger, already registered in `src/lib/chartAnimate.ts`), `postgres` (via existing `voiceMemberSql`), Tailwind CSS, `lucide-react`. No new dependencies.

## Global Constraints

- No new npm dependencies — reuse existing `recharts`, `gsap`, `lucide-react`.
- Do not modify `VoiceMemberPodium.tsx`, `VoiceMemberTable.tsx`, `/api/voice-member/top-senders/route.ts`, or `/api/voice-member/kpi/route.ts` — all reused as-is.
- No new color map needed: `voice_members.line_name` values (`Mould-RCS`, `Finishing`, `Core Making`) already match the existing `lineColor()` keys in `chartTheme.ts`.
- "Active" account = a `member_accounts` row with `role = 'member'` whose `nama` exactly matches at least one `voice_members.member_name` (same exact-match convention as the existing `top-senders` route's join). Percent = active ÷ total `member_accounts` rows with `role = 'member'` (admin excluded from both). Confirmed with user.
- The active-accounts card is a **number stat, not a pie/donut** — explicit user direction.
- Failure/loading/empty states must match `ProblemProduksiSummaryCards`'/`HenkatenSummaryCards`' pattern exactly: `failed` → `"Data tidak tersedia."` text; no data yet → skeleton pulse; empty donut result → `"Belum ada data."`.
- No automated test suite exists in this project (no Jest/Vitest/Playwright config). Verification is manual: `tsc --noEmit`, `eslint`, and a live dev-server check via curl/browser.

---

### Task 1: By-line totals API route

**Files:**
- Create: `src/app/api/voice-member/by-line/route.ts`

**Interfaces:**
- Consumes: `voiceMemberSql` from `@/db/voiceMember` (existing export, unchanged).
- Produces: `GET /api/voice-member/by-line` returning JSON `{ items: { line: string; total: number; percent: number }[]; total: number }`, `items` sorted by `total` descending, `Cache-Control: no-store`. On error, returns `{ items: [], total: 0 }` with HTTP 500.

- [ ] **Step 1: Write the route**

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

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/app/api/voice-member/by-line/route.ts`

- [ ] **Step 3: Start the dev server and verify the endpoint live**

Run (background): `npm run dev`
Then: `curl -s http://localhost:3000/api/voice-member/by-line`
Expected: `{"items":[{"line":"Mould-RCS","total":39,"percent":75},{"line":"Finishing","total":7,"percent":13.5},{"line":"Core Making","total":6,"percent":11.5}],"total":52}` (exact numbers depend on current live data; percentages sum to ~100).

- [ ] **Step 4: Commit**

```bash
git add src/app/api/voice-member/by-line/route.ts
git commit -m "feat: add voice-member by-line totals API route"
```

---

### Task 2: Active accounts API route

**Files:**
- Create: `src/app/api/voice-member/active-accounts/route.ts`

**Interfaces:**
- Consumes: `voiceMemberSql` from `@/db/voiceMember` (existing export, unchanged).
- Produces: `GET /api/voice-member/active-accounts` returning JSON `{ active: number; total: number; percent: number }`, `Cache-Control: no-store`. On error, returns `{ active: 0, total: 0, percent: 0 }` with HTTP 500.

- [ ] **Step 1: Write the route**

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

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/app/api/voice-member/active-accounts/route.ts`

- [ ] **Step 3: Start the dev server and verify the endpoint live**

Run (background, if not already running): `npm run dev`
Then: `curl -s http://localhost:3000/api/voice-member/active-accounts`
Expected: `{"active":16,"total":26,"percent":61.5}` (exact numbers depend on current live data).

- [ ] **Step 4: Commit**

```bash
git add src/app/api/voice-member/active-accounts/route.ts
git commit -m "feat: add voice-member active-accounts API route"
```

---

### Task 3: VoiceMemberSummaryCards component

**Files:**
- Create: `src/components/VoiceMemberSummaryCards.tsx`

**Interfaces:**
- Consumes: `GET /api/voice-member/by-line` (Task 1), `GET /api/voice-member/active-accounts` (Task 2); `CARD_BORDER`, `TEXT_PRIMARY`, `TEXT_MUTED`, `lineColor` from `@/lib/chartTheme` (existing, unchanged); `animatePieSweep` from `@/lib/chartAnimate` (existing, unchanged); `AnimatedNumber` from `@/components/AnimatedNumber` (existing, unchanged).
- Produces: `export function VoiceMemberSummaryCards()` — a self-contained client component with no props, consumed by Task 4.

- [ ] **Step 1: Write `VoiceMemberSummaryCards.tsx`**

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { PieChart as PieChartIcon, UserCheck, Users } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip } from 'recharts';
import { CARD_BORDER, TEXT_PRIMARY, TEXT_MUTED, lineColor } from '@/lib/chartTheme';
import { animatePieSweep } from '@/lib/chartAnimate';
import { AnimatedNumber } from '@/components/AnimatedNumber';

interface LineItem {
  line: string;
  total: number;
  percent: number;
}

interface LineResponse {
  items: LineItem[];
  total: number;
}

interface ActiveAccountsResponse {
  active: number;
  total: number;
  percent: number;
}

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

function LineTooltip({ active, payload }: { active?: boolean; payload?: { payload: LineItem }[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="font-data rounded-lg px-3 py-2" style={{ background: '#0a152e', border: `1px solid ${CARD_BORDER}` }}>
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>{item.line}</div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>{item.total} voice member · {item.percent}%</div>
    </div>
  );
}

export function VoiceMemberSummaryCards() {
  const [line, setLine] = useState<LineResponse | null>(null);
  const [active, setActive] = useState<ActiveAccountsResponse | null>(null);
  const [failedLine, setFailedLine] = useState(false);
  const [failedActive, setFailedActive] = useState(false);
  const pieWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/voice-member/by-line')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: LineResponse) => setLine(d))
      .catch(() => setFailedLine(true));

    fetch('/api/voice-member/active-accounts')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: ActiveAccountsResponse) => setActive(d))
      .catch(() => setFailedActive(true));
  }, []);

  // Same conic-gradient sweep-mask reveal as HenkatenSummaryCards' category
  // pie, via the shared helper.
  useEffect(() => {
    const el = pieWrapRef.current;
    if (!el || !line || line.items.length === 0) return;

    const tl = animatePieSweep(el);

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      el.style.maskImage = '';
      el.style.webkitMaskImage = '';
    };
  }, [line]);

  return (
    <div className="flex flex-col gap-3 mt-3 h-full">
      {/* Card 1 — Pengirim per Line donut */}
      <StatCard>
        <CardHeader icon={<PieChartIcon size={14} />} label="Pengirim per Line" />
        {failedLine ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Data tidak tersedia.</p>
        ) : !line ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-24 h-24 rounded-full animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
          </div>
        ) : line.items.length === 0 ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Belum ada data.</p>
        ) : (
          <div className="flex items-center gap-4">
            <div ref={pieWrapRef} style={{ transformOrigin: '50% 50%' }}>
              <PieChart width={104} height={104}>
                <Pie
                  data={line.items}
                  dataKey="total"
                  nameKey="line"
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={50}
                  paddingAngle={line.items.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                >
                  {line.items.map((item) => (
                    <Cell key={item.line} fill={lineColor(item.line)} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<LineTooltip />} />
              </PieChart>
            </div>

            <ul className="flex-1 min-w-0 flex flex-col gap-1.5">
              {line.items.map((item) => (
                <li key={item.line} className="flex items-center gap-1.5 text-[11px] min-w-0">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: lineColor(item.line) }} />
                  <span className="truncate" style={{ color: TEXT_MUTED }}>{item.line}</span>
                  <span className="ml-auto font-bold shrink-0" style={{ color: TEXT_PRIMARY }}>{item.percent}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </StatCard>

      {/* Card 2 — Pengguna Aktif number stat (not a chart) */}
      <StatCard>
        <CardHeader icon={<UserCheck size={14} />} label="Pengguna Aktif" />
        {failedActive || !active ? (
          <div className="h-[34px] w-16 rounded animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
        ) : (
          <>
            <div className="text-[28px] sm:text-[30px] font-bold leading-none" style={{ color: TEXT_PRIMARY }}>
              <AnimatedNumber value={active.active} />
            </div>
            <div className="text-[11px] mt-1" style={{ color: TEXT_MUTED }}>
              dari {active.total} akun terdaftar
            </div>
            <div className="flex items-center gap-1 mt-2 text-[11.5px] font-semibold" style={{ color: '#10B981' }}>
              <Users size={13} />
              {active.percent}% akun aktif mengirim
            </div>
          </>
        )}
      </StatCard>
    </div>
  );
}
```

- [ ] **Step 2: Typecheck and lint**

Run: `npx tsc --noEmit`
Expected: no errors referencing `src/components/VoiceMemberSummaryCards.tsx`

Run: `npx eslint src/components/VoiceMemberSummaryCards.tsx`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add src/components/VoiceMemberSummaryCards.tsx
git commit -m "feat: add VoiceMemberSummaryCards (by-line donut + active-accounts stat)"
```

---

### Task 4: Wire into dashboard page as 2:1 grid

**Files:**
- Modify: `src/app/dashboard/page.tsx:15` (import block), `src/app/dashboard/page.tsx:87-99` (Voice Member `DashboardAppSection` body)

**Interfaces:**
- Consumes: `VoiceMemberSummaryCards` (Task 3, `@/components/VoiceMemberSummaryCards`), `VoiceMemberPodium`/`VoiceMemberTable` (existing, unchanged).
- Produces: the Voice Member section on `/dashboard` renders `VoiceMemberPodium` full-width, then a `grid-cols-1 lg:grid-cols-3` layout for the table + new cards, identical in structure to the Problem Produksi/Henkaten sections above it.

- [ ] **Step 1: Add the import**

In `src/app/dashboard/page.tsx`, after line 15 (`import { VoiceMemberTable } from '@/components/VoiceMemberTable';`), add:

```tsx
import { VoiceMemberSummaryCards } from '@/components/VoiceMemberSummaryCards';
```

- [ ] **Step 2: Re-wrap the Voice Member section body**

Replace this block (current lines 87–99):

```tsx
        <DashboardAppSection
          name="Voice Member"
          blurb="Data diambil langsung dari aplikasi Voice Member — peringkat pengirim aspirasi terbanyak."
        >
          {apps.voiceMember ? (
            <>
              <VoiceMemberPodium />
              <VoiceMemberTable />
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>
```

with:

```tsx
        <DashboardAppSection
          name="Voice Member"
          blurb="Data diambil langsung dari aplikasi Voice Member — peringkat pengirim aspirasi terbanyak."
        >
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
1. Load `http://localhost:3000/dashboard`, scroll to the "Voice Member" section.
2. Confirm the podium (top 3) still renders full-width, unchanged, above the grid.
3. Confirm below the podium the section is 2:1 at desktop width: `VoiceMemberTable` on the left (wider), the new donut + active-accounts cards stacked on the right (narrower) — matching the Problem Produksi/Henkaten sections' proportions.
4. Confirm the donut shows 3 slices (Mould-RCS/Finishing/Core Making) with percentages next to each in the legend, summing to 100%, colored consistently with `HenkatenByLineChart`'s line colors, and that it sweeps into view (empty ring → full ring) once scrolled into the viewport — not an instant snap.
5. Confirm the "Pengguna Aktif" card shows a big number that counts up on scroll into view, a "dari N akun terdaftar" subtitle, and a percentage line below — no pie/donut on this card.
6. Resize the browser below the `lg` breakpoint and confirm the section stacks to a single column (table, then the two new cards, in that order).
7. In developer Settings, toggle Voice Member realtime off, reload `/dashboard`, confirm the entire Voice Member section (including the new cards) is replaced by `RealtimeOffPlaceholder` — no partial/broken render.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/page.tsx
git commit -m "feat: lay out Voice Member dashboard section 2:1 with by-line/active-accounts cards"
```

---

## Self-Review Notes

- **Spec coverage:** By-line donut with percentages (Task 1 + Task 3 Card 1), active-accounts number stat with the confirmed definition and percent formula (Task 2 + Task 3 Card 2), 2:1 layout next to the ranking table with podium untouched (Task 4) — all spec sections covered.
- **Placeholder scan:** No TBDs; every step contains literal code or an exact manual-check description.
- **Type consistency:** `LineItem { line, total, percent }` (Task 3) matches Task 1's route output shape exactly. `ActiveAccountsResponse { active, total, percent }` (Task 3) matches Task 2's route output shape exactly. `lineColor()` and `animatePieSweep()` are imported and called with their existing signatures, unchanged from `chartTheme.ts`/`chartAnimate.ts`. `VoiceMemberSummaryCards` is a named export consumed by name in Task 4, matching every other dashboard component's export convention.
