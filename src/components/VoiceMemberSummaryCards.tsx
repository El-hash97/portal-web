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
function StatCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`font-data rounded-xl px-3.5 py-3 ${className}`} style={{ border: `1px solid ${CARD_BORDER}` }}>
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
                <Tooltip
                  content={<LineTooltip />}
                  allowEscapeViewBox={{ x: true, y: true }}
                  wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                />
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
      <StatCard className="pb-5">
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
