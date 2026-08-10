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
