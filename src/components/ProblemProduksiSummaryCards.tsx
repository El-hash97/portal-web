'use client';

import { useEffect, useRef, useState } from 'react';
import { PieChart as PieChartIcon, TrendingUp, TrendingDown, Minus, Clock, CheckCircle2 } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip } from 'recharts';
import { gsap } from 'gsap';
import { CARD_BORDER, TEXT_PRIMARY, TEXT_MUTED } from '@/lib/chartTheme';
import { AnimatedNumber } from '@/components/AnimatedNumber';

interface KpiSummary {
  total: number;
  onProgress: number;
  finish: number;
  thisMonthTotal: number;
  lastMonthTotal: number;
  monthChangePercent: number;
}

interface PicItem {
  pic: string;
  count: number;
  percent: number;
}

interface PicSummary {
  items: PicItem[];
  total: number;
}

const PIC_COLORS = ['#EB0A1E', '#3B82F6', '#10B981', '#F59E0B', '#A855F7', '#0EA5E9', '#EC4899'];
const picColor = (i: number) => PIC_COLORS[i % PIC_COLORS.length];

function PicTooltip({ active, payload }: { active?: boolean; payload?: { payload: PicItem }[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div
      className="font-data rounded-lg px-3 py-2"
      style={{ background: '#0a152e', border: `1px solid ${CARD_BORDER}` }}
    >
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>{item.pic}</div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>{item.count} problem · {item.percent}%</div>
    </div>
  );
}

/** A single small stat card — shared shell for the "this month" and
 * "on progress → finish" cards, which sit stacked below the PIC pie card. */
function StatCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="font-data rounded-xl px-3.5 py-3"
      style={{ border: `1px solid ${CARD_BORDER}` }}
    >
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

export function ProblemProduksiSummaryCards() {
  const [kpi, setKpi] = useState<KpiSummary | null>(null);
  const [pic, setPic] = useState<PicSummary | null>(null);
  const [failedKpi, setFailedKpi] = useState(false);
  const [failedPic, setFailedPic] = useState(false);
  const pieWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/problem-produksi/kpi')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: KpiSummary) => setKpi(d))
      .catch(() => setFailedKpi(true));

    fetch('/api/problem-produksi/pic-summary')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: PicSummary) => setPic(d))
      .catch(() => setFailedPic(true));
  }, []);

  // Recharts' own draw animation is off (isAnimationActive={false}), so give
  // the pie a GSAP entrance instead: a conic-gradient mask sweeps clockwise
  // from 0deg to 360deg, revealing the ring from nothing to fully drawn —
  // a true circular reveal rather than just a rotate/fade.
  useEffect(() => {
    const el = pieWrapRef.current;
    if (!el || !pic || pic.items.length === 0) return;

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
  }, [pic]);

  const change = kpi?.monthChangePercent ?? 0;
  // More problems this month is worse, not better — red for an increase,
  // green for a decrease, matching the semantics rather than the sign.
  const changeColor = change > 0 ? '#EB0A1E' : change < 0 ? '#10B981' : TEXT_MUTED;
  const ChangeIcon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;

  const finishPercent = kpi && kpi.total > 0 ? Math.round((kpi.finish / kpi.total) * 1000) / 10 : 0;

  return (
    <div className="flex flex-col gap-2.5 mt-3 h-full">
      {/* Card 1 — PIC Perbaikan pie breakdown */}
      <StatCard>
        <CardHeader icon={<PieChartIcon size={14} />} label="Summary PIC Perbaikan" />
        {failedPic ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Data tidak tersedia.</p>
        ) : !pic ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-24 h-24 rounded-full animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
          </div>
        ) : pic.items.length === 0 ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Belum ada data.</p>
        ) : (
          <div className="flex items-center gap-4">
            <div ref={pieWrapRef} style={{ transformOrigin: '50% 50%' }}>
              <PieChart width={104} height={104}>
                <Pie
                  data={pic.items}
                  dataKey="count"
                  nameKey="pic"
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={50}
                  paddingAngle={pic.items.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                >
                  {pic.items.map((item, i) => (
                    <Cell key={item.pic} fill={picColor(i)} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<PicTooltip />} />
              </PieChart>
            </div>

            <ul className="flex-1 min-w-0 flex flex-col gap-1.5">
              {pic.items.slice(0, 4).map((item, i) => (
                <li key={item.pic} className="flex items-center gap-1.5 text-[11px] min-w-0">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: picColor(i) }} />
                  <span className="truncate" style={{ color: TEXT_MUTED }}>{item.pic}</span>
                  <span className="ml-auto font-bold shrink-0" style={{ color: TEXT_PRIMARY }}>{item.percent}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </StatCard>

      {/* Card 2 — total problems this month + change vs last month */}
      <StatCard>
        <CardHeader icon={<Clock size={14} />} label="Problem Bulan Ini" />
        {failedKpi || !kpi ? (
          <div className="h-[34px] w-16 rounded animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
        ) : (
          <>
            <div className="text-[28px] sm:text-[30px] font-bold leading-none" style={{ color: TEXT_PRIMARY }}>
              <AnimatedNumber value={kpi.thisMonthTotal} />
            </div>
            <div className="flex items-center gap-1 mt-2 text-[11.5px] font-semibold" style={{ color: changeColor }}>
              <ChangeIcon size={13} />
              {change === 0 ? 'Sama seperti' : `${Math.abs(change)}%`} dari bulan lalu
            </div>
          </>
        )}
      </StatCard>

      {/* Card 3 — on progress vs finish, with completion percentage */}
      <StatCard>
        <CardHeader icon={<CheckCircle2 size={14} />} label="On Progress → Finish" />
        {failedKpi || !kpi ? (
          <div className="h-[34px] w-24 rounded animate-pulse" style={{ background: 'rgba(217,226,255,0.10)' }} />
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <div>
                <div className="text-[22px] sm:text-[24px] font-bold leading-none" style={{ color: '#F59E0B' }}>
                  <AnimatedNumber value={kpi.onProgress} />
                </div>
                <div className="text-[10.5px] mt-1" style={{ color: TEXT_MUTED }}>On Progress</div>
              </div>
              <span className="text-[13px]" style={{ color: TEXT_MUTED }}>→</span>
              <div>
                <div className="text-[22px] sm:text-[24px] font-bold leading-none" style={{ color: '#10B981' }}>
                  <AnimatedNumber value={kpi.finish} />
                </div>
                <div className="text-[10.5px] mt-1" style={{ color: TEXT_MUTED }}>Finish</div>
              </div>
            </div>
            <div className="text-[11.5px] font-semibold mt-2.5" style={{ color: '#10B981' }}>
              {finishPercent}% selesai
            </div>
          </>
        )}
      </StatCard>
    </div>
  );
}
