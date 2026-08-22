"use client";

import { useEffect, useRef, useState } from "react";
import { PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { CARD_BORDER, TEXT_PRIMARY, TEXT_MUTED, statusColor } from "@/lib/chartTheme";
import { animatePieSweep } from "@/lib/chartAnimate";

interface LineStatus {
  line_name: string;
  onProgress: number;
  finish: number;
  total: number;
}

interface StatusSlice {
  status: string;
  total: number;
  percent: number;
}

const SKELETON_COUNT = 5;

function toSlices(line: LineStatus): StatusSlice[] {
  const { onProgress, finish, total } = line;
  return [
    { status: "On Progress", total: onProgress, percent: total > 0 ? Math.round((onProgress / total) * 1000) / 10 : 0 },
    { status: "Finish", total: finish, percent: total > 0 ? Math.round((finish / total) * 1000) / 10 : 0 },
  ];
}

function StatusTooltip({ active, payload }: { active?: boolean; payload?: { payload: StatusSlice }[] }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="font-data rounded-lg px-3 py-2" style={{ background: "#0a152e", border: `1px solid ${CARD_BORDER}` }}>
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>{item.status}</div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>{item.total} henkaten · {item.percent}%</div>
    </div>
  );
}

/** One mini donut for a single production line: On Progress vs Finish. */
function LineDonut({ line, divider }: { line: LineStatus; divider: boolean }) {
  const slices = toSlices(line).filter((s) => s.total > 0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || slices.length === 0) return;

    const tl = animatePieSweep(el);
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      el.style.maskImage = "";
      el.style.webkitMaskImage = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.line_name]);

  return (
    <div
      className="flex flex-col items-center gap-2 pr-3"
      style={divider ? { borderRight: `1px solid ${CARD_BORDER}` } : undefined}
    >
      <span
        className="text-[10.5px] sm:text-[11px] font-semibold text-center truncate w-full"
        style={{ color: TEXT_PRIMARY }}
      >
        {line.line_name}
      </span>
      {slices.length === 0 ? (
        <div className="w-[72px] h-[72px] rounded-full" style={{ background: "rgba(217,226,255,0.08)" }} />
      ) : (
        <div ref={wrapRef} style={{ transformOrigin: "50% 50%" }}>
          <PieChart width={72} height={72}>
            <Pie
              data={slices}
              dataKey="total"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={20}
              outerRadius={34}
              paddingAngle={slices.length > 1 ? 2 : 0}
              isAnimationActive={false}
            >
              {slices.map((s) => (
                <Cell key={s.status} fill={statusColor(s.status)} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              content={<StatusTooltip />}
              allowEscapeViewBox={{ x: true, y: true }}
              wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
            />
          </PieChart>
        </div>
      )}
      <ul className="flex flex-col gap-0.5 w-full">
        {toSlices(line).map((s) => (
          <li key={s.status} className="flex items-center gap-1 text-[10px] min-w-0">
            <span className="w-1.5 h-1.5 rounded-sm shrink-0" style={{ background: statusColor(s.status) }} />
            <span className="truncate" style={{ color: TEXT_MUTED }}>{s.status}</span>
            <span className="ml-auto font-bold shrink-0" style={{ color: TEXT_PRIMARY }}>{s.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Below HenkatenByLineChart: one small On Progress vs Finish donut per production line. */
export function HenkatenLineStatusChart() {
  const [data, setData] = useState<LineStatus[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/henkaten-kpi/by-line-status")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: LineStatus[]) => setData(d))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div
      className="font-data rounded-xl px-3 sm:px-4 pt-3 sm:pt-3.5 pb-3 sm:pb-3.5 mt-5"
      style={{ border: `1px solid ${CARD_BORDER}` }}
    >
      <div className="flex items-center gap-2 pl-1 sm:pl-2 mb-3">
        <PieChartIcon size={15} style={{ color: TEXT_MUTED }} />
        <span
          className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest"
          style={{ color: TEXT_MUTED }}
        >
          Henkaten per Line — Status
        </span>
      </div>

      {failed ? (
        <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Data tidak tersedia.</p>
      ) : !data ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <div key={i} className="flex justify-center">
              <div
                className="w-[72px] h-[72px] rounded-full animate-pulse"
                style={{ background: "rgba(217,226,255,0.10)" }}
              />
            </div>
          ))}
        </div>
      ) : data.length === 0 ? (
        <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>Belum ada data.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {data.map((line, i) => (
            <LineDonut key={line.line_name} line={line} divider={i < data.length - 1} />
          ))}
        </div>
      )}
    </div>
  );
}
