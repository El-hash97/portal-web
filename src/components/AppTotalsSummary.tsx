'use client';

import { useEffect, useState } from 'react';
import { FileEdit, AlertTriangle, Mic, TrendingUp } from 'lucide-react';
import { AnimatedNumber } from '@/components/AnimatedNumber';

const CARD_BORDER = '#2f3952';
const TEXT_PRIMARY = '#f5f7ff';
const TEXT_MUTED = 'rgba(217,226,255,0.55)';

/* Same icon + accent color as each app's card on the home grid (see
   PortalAppCard.tsx's CARD_META) so this summary reads as one visual
   language with the cards above it, just aggregated to a grand total. */
const SUMMARY_ITEMS = [
  { key: 'problemProduksi', label: 'Problem Produksi', icon: AlertTriangle, color: '#F97316', endpoint: '/api/problem-produksi/kpi' },
  { key: 'henkaten',        label: 'e-Henkaten',        icon: FileEdit,      color: '#EB0A1E', endpoint: '/api/henkaten-kpi' },
  { key: 'voiceMember',     label: 'Voice Member',      icon: Mic,           color: '#A855F7', endpoint: '/api/voice-member/kpi' },
  { key: 'kaizenOrder',     label: 'Kaizen Order',      icon: TrendingUp,    color: '#10B981', endpoint: '/api/kaizen/kpi' },
] as const;

type Key = (typeof SUMMARY_ITEMS)[number]['key'];
type Totals = Partial<Record<Key, number | null>>;

export function AppTotalsSummary() {
  const [totals, setTotals] = useState<Totals>({});
  const [failedAll, setFailedAll] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled(
      SUMMARY_ITEMS.map((item) =>
        fetch(item.endpoint).then((r) => (r.ok ? r.json() : Promise.reject())),
      ),
    ).then((results) => {
      if (cancelled) return;
      const next: Totals = {};
      let anyOk = false;
      results.forEach((res, i) => {
        const key = SUMMARY_ITEMS[i].key;
        if (res.status === 'fulfilled') {
          next[key] = (res.value?.total as number | undefined) ?? 0;
          anyOk = true;
        } else {
          next[key] = null;
        }
      });
      setTotals(next);
      setFailedAll(!anyOk);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const loading = Object.keys(totals).length === 0 && !failedAll;

  return (
    <div
      className="font-data rounded-xl px-3 sm:px-4 pt-3 sm:pt-3.5 pb-3 sm:pb-3.5 flex flex-wrap items-stretch justify-between gap-4 sm:gap-8 mt-3"
      style={{ border: `1px solid ${CARD_BORDER}` }}
    >
      <div className="flex items-center gap-2 pl-1 sm:pl-2 w-full sm:w-auto">
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{
            background: failedAll ? '#EB0A1E' : '#10B981',
            boxShadow: failedAll ? '0 0 0 3px rgba(235,10,30,0.18)' : '0 0 0 3px rgba(16,185,129,0.18)',
          }}
        />
        <span className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest leading-tight" style={{ color: TEXT_MUTED }}>
          Ringkasan<br />Aplikasi{failedAll ? ' · Offline' : ''}
        </span>
      </div>

      {failedAll ? (
        <div className="w-full sm:w-auto flex-1 flex items-center justify-center py-3 sm:py-0">
          <span className="text-[13px]" style={{ color: TEXT_MUTED }}>Data ringkasan tidak tersedia.</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-5 sm:gap-10 flex-1 sm:justify-center w-full sm:w-auto" aria-live="polite">
          {SUMMARY_ITEMS.map((item, i) => {
            const Icon = item.icon;
            const value = totals[item.key];
            return (
              <div key={item.key} className="flex items-center gap-2.5 sm:gap-3.5">
                {i > 0 && <div className="hidden sm:block w-px h-11" style={{ background: CARD_BORDER }} />}
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: `${item.color}1f`, border: `1px solid ${item.color}40` }}
                >
                  <Icon size={14} className="sm:hidden" style={{ color: item.color }} />
                  <Icon size={16} className="hidden sm:block" style={{ color: item.color }} />
                </div>
                <div className="min-w-0">
                  {loading || value === undefined ? (
                    <div className="h-[20px] sm:h-[26px] w-9 rounded animate-pulse" style={{ background: 'rgba(217,226,255,0.12)' }} />
                  ) : (
                    <div className="text-[20px] sm:text-[26px] font-bold leading-none" style={{ color: TEXT_PRIMARY }}>
                      <AnimatedNumber value={value ?? 0} />
                    </div>
                  )}
                  <div className="text-[10.5px] sm:text-[12px] font-medium leading-snug mt-1" style={{ color: TEXT_MUTED }}>
                    Total {item.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
