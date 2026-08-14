"use client";

import { useEffect, useRef, useState } from "react";
import { TrendingUp, ChevronDown } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  CARD_BORDER,
  TEXT_PRIMARY,
  TEXT_MUTED,
  AXIS_LINE,
  GRID_LINE,
  tickStyle,
} from "@/lib/chartTheme";
import { animateLines } from "@/lib/chartAnimate";

interface MonthRow {
  month: string;
  total: number;
}

interface TrendResponse {
  years: number[];
  data: MonthRow[];
}

interface TrendState {
  year: number;
  data: TrendResponse;
}

const CHART_H = 180;

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div
      className="font-data rounded-lg px-3 py-2"
      style={{
        background: "#0a152e",
        border: `1px solid ${CARD_BORDER}`,
        minWidth: 120,
      }}
    >
      <div className="text-[11px] font-bold" style={{ color: TEXT_PRIMARY }}>
        {label}
      </div>
      <div className="text-[11px]" style={{ color: TEXT_MUTED }}>
        {val} henkaten
      </div>
    </div>
  );
}

export function HenkatenMonthlyTrendChart() {
  const [resp, setResp] = useState<TrendState | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear(),
  );
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/henkaten-kpi/trend?year=${selectedYear}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: TrendResponse) => {
        setFailed(false);
        setResp({ year: selectedYear, data: d });
        if (d.years && !d.years.includes(selectedYear) && d.years.length > 0) {
          setSelectedYear(d.years[0]);
        }
      })
      .catch(() => setFailed(true));
  }, [selectedYear]);

  useEffect(() => {
    if (!resp || !chartRef.current) return;
    const container = chartRef.current;
    const frame = requestAnimationFrame(() => animateLines(container));
    return () => cancelAnimationFrame(frame);
  }, [resp]);

  const loading = !resp || resp.year !== selectedYear;
  const rows = loading ? [] : (resp.data.data ?? []);
  const hasData = rows.some((r) => r.total > 0);
  const years = loading ? [selectedYear] : resp.data.years ?? [selectedYear];

  return (
    <div
      className="font-data rounded-xl px-3.5 py-3 h-full flex flex-col"
      style={{ border: `1px solid ${CARD_BORDER}` }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp size={14} style={{ color: TEXT_MUTED }} />
          <span
            className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: TEXT_MUTED }}
          >
            Trend Bulanan
          </span>
        </div>

        {years.length > 1 && (
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="appearance-none bg-transparent outline-none cursor-pointer pl-2 pr-6 py-1 text-[11px] font-semibold rounded"
              style={{
                color: TEXT_PRIMARY,
                border: `1px solid ${CARD_BORDER}`,
                background: "rgba(217,226,255,0.03)",
              }}
            >
              {years.map((y) => (
                <option key={y} value={y} style={{ background: "#0a152e" }}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: TEXT_MUTED }}
            />
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-center">
        {failed ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>
            Data trend bulanan tidak tersedia.
          </p>
        ) : loading ? (
          <div className="flex items-end justify-center gap-6 py-4" aria-hidden="true">
            {[0.55, 0.8, 0.4, 0.7, 0.5].map((ratio, i) => (
              <div
                key={i}
                className="w-2 rounded-t-md animate-pulse"
                style={{
                  height: Math.round(110 * ratio),
                  background: "rgba(217,226,255,0.10)",
                }}
              />
            ))}
          </div>
        ) : !hasData ? (
          <p className="text-[12px] py-6 text-center" style={{ color: TEXT_MUTED }}>
            Belum ada data untuk tahun {selectedYear}.
          </p>
        ) : (
          <div ref={chartRef} style={{ height: CHART_H }} role="img">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 16, right: 12, left: -20, bottom: 4 }}>
                <CartesianGrid stroke={GRID_LINE} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  axisLine={{ stroke: AXIS_LINE }}
                  tickLine={{ stroke: AXIS_LINE }}
                  tick={tickStyle}
                  padding={{ left: 20, right: 20 }}
                />
                <YAxis
                  allowDecimals={false}
                  width={40}
                  axisLine={{ stroke: AXIS_LINE }}
                  tickLine={{ stroke: AXIS_LINE }}
                  tick={tickStyle}
                />
                <Tooltip
                  cursor={{ stroke: "rgba(217,226,255,0.1)" }}
                  content={<ChartTooltip />}
                />

                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#3B82F6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0a152e", stroke: "#3B82F6", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "#3B82F6", stroke: "#0a152e", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
