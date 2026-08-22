"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ArrowRightLeft, PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { CARD_BORDER, TEXT_PRIMARY, TEXT_MUTED } from "@/lib/chartTheme";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { animatePieSweep } from "@/lib/chartAnimate";

interface CategoryItem {
  category: string;
  count: number;
  percent: number;
}

interface CategoryResponse {
  items: CategoryItem[];
  total: number;
}

interface KaizenSummary {
  total: number;
  finish: number;
  finishPercent: number;
  thisMonthTotal: number;
  thisMonthOnProgress: number;
  thisMonthFinish: number;
  thisMonthFinishPercent: number;
}

const COLORS = [
  "#3B82F6",
  "#F59E0B",
  "#10B981",
  "#A855F7",
  "#EB0A1E",
  "#0EA5E9",
  "#EC4899",
];
const catColor = (i: number) => COLORS[i % COLORS.length];

function CatTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: CategoryItem }[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div
      className="font-data rounded-lg px-3 py-2"
      style={{
        background: "#0a152e",
        border: `1px solid ${CARD_BORDER}`,
      }}
    >
      <div
        className="text-[11px] font-bold"
        style={{ color: TEXT_PRIMARY }}
      >
        {item.category}
      </div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>
        {item.count} kaizen · {item.percent}%
      </div>
    </div>
  );
}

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

function CardHeader({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <span style={{ color: TEXT_MUTED }}>{icon}</span>
      <span
        className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-widest"
        style={{ color: TEXT_MUTED }}
      >
        {label}
      </span>
    </div>
  );
}

export function KaizenSummaryCards() {
  const [data, setData] = useState<KaizenSummary | null>(null);
  const [failed, setFailed] = useState(false);
  
  const [cat, setCat] = useState<CategoryResponse | null>(null);
  const [failedCat, setFailedCat] = useState(false);
  const pieWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/kaizen/summary")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: KaizenSummary) => setData(d))
      .catch(() => setFailed(true));
      
    fetch("/api/kaizen/by-category")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: CategoryResponse) => setCat(d))
      .catch(() => setFailedCat(true));
  }, []);
  
  useEffect(() => {
    const el = pieWrapRef.current;
    if (!el || !cat || cat.items.length === 0) return;

    const tl = animatePieSweep(el);

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      el.style.maskImage = "";
      el.style.webkitMaskImage = "";
    };
  }, [cat]);

  return (
    <div className="flex flex-col gap-2.5 mt-3 h-full">
      {/* Card 1 — Category pie breakdown */}
      <StatCard>
        <CardHeader icon={<PieChartIcon size={14} />} label="Kaizen per Kategori" />
        {failedCat ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>
            Data tidak tersedia.
          </p>
        ) : !cat ? (
          <div className="flex items-center justify-center py-6">
            <div
              className="w-24 h-24 rounded-full animate-pulse"
              style={{ background: "rgba(217,226,255,0.10)" }}
            />
          </div>
        ) : cat.items.length === 0 ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>
            Belum ada data.
          </p>
        ) : (
          <div className="flex items-center gap-4">
            <div ref={pieWrapRef} style={{ transformOrigin: "50% 50%" }}>
              <PieChart width={104} height={104}>
                <Pie
                  data={cat.items}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={50}
                  paddingAngle={cat.items.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                >
                  {cat.items.map((item, i) => (
                    <Cell key={item.category} fill={catColor(i)} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  content={<CatTooltip />}
                  allowEscapeViewBox={{ x: true, y: true }}
                  wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                />
              </PieChart>
            </div>

            <ul className="flex-1 min-w-0 flex flex-col gap-1.5">
              {cat.items.slice(0, 4).map((item, i) => (
                <li key={item.category} className="flex items-center gap-1.5 text-[11px] min-w-0">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: catColor(i) }} />
                  <span className="truncate" style={{ color: TEXT_MUTED }}>{item.category}</span>
                  <span className="ml-auto font-bold shrink-0" style={{ color: TEXT_PRIMARY }}>
                    {item.percent}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </StatCard>

      {/* Card 2 — Total Kaizen Finish */}
      <StatCard>
        <CardHeader
          icon={<CheckCircle2 size={14} />}
          label="Total Kaizen Finish"
        />
        {failed || !data ? (
          <div
            className="h-[34px] w-16 rounded animate-pulse"
            style={{ background: "rgba(217,226,255,0.10)" }}
          />
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <div
                className="text-[28px] sm:text-[30px] font-bold leading-none"
                style={{ color: "#10B981" }}
              >
                <AnimatedNumber value={data.finish} />
              </div>
              <span
                className="text-[13px] font-medium"
                style={{ color: TEXT_MUTED }}
              >
                / {data.total}
              </span>
            </div>
            <div
              className="text-[11.5px] font-semibold mt-2"
              style={{ color: "#10B981" }}
            >
              {data.finishPercent}% selesai
            </div>
          </>
        )}
      </StatCard>

      {/* Card 3 — Progress -> Finish Bulan Ini */}
      <StatCard>
        <CardHeader
          icon={<ArrowRightLeft size={14} />}
          label="Progress → Finish Bulan Ini"
        />
        {failed || !data ? (
          <div
            className="h-[34px] w-24 rounded animate-pulse"
            style={{ background: "rgba(217,226,255,0.10)" }}
          />
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <div>
                <div
                  className="text-[22px] sm:text-[24px] font-bold leading-none"
                  style={{ color: "#F59E0B" }}
                >
                  <AnimatedNumber value={data.thisMonthOnProgress} />
                </div>
                <div
                  className="text-[10.5px] mt-1"
                  style={{ color: TEXT_MUTED }}
                >
                  On Progress
                </div>
              </div>
              <span className="text-[13px]" style={{ color: TEXT_MUTED }}>
                →
              </span>
              <div>
                <div
                  className="text-[22px] sm:text-[24px] font-bold leading-none"
                  style={{ color: "#10B981" }}
                >
                  <AnimatedNumber value={data.thisMonthFinish} />
                </div>
                <div
                  className="text-[10.5px] mt-1"
                  style={{ color: TEXT_MUTED }}
                >
                  Finish
                </div>
              </div>
            </div>
            <div
              className="text-[11.5px] font-semibold mt-2.5"
              style={{ color: "#10B981" }}
            >
              {data.thisMonthFinishPercent}% selesai bulan ini
            </div>
          </>
        )}
      </StatCard>
    </div>
  );
}
