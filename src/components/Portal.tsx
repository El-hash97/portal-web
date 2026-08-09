'use client';

import { HeroSection } from './HeroSection';
import { AppTotalsSummary } from './AppTotalsSummary';
import { RealtimeOffPlaceholder } from './RealtimeOffPlaceholder';
import { useRealtimeStore } from '@/context/RealtimeContext';

export function Portal() {
  const { apps, loading } = useRealtimeStore();
  // The home summary aggregates all 4 apps into one card; hide it only when
  // every app's live data is off, not just one — per-app control lives on
  // the Dashboard page itself.
  const enabled = Object.values(apps).some(Boolean);

  return (
    <div className="flex-1 flex flex-col">
      <HeroSection />
      <div className="px-4 sm:px-10 lg:px-12 pt-2 pb-8 sm:pb-10">
        <div className="max-w-6xl w-full mx-auto flex items-stretch gap-4">
          <div className="flex-1 min-w-0">
            {loading ? (
              <div
                className="h-[76px] rounded-xl animate-pulse"
                style={{ background: 'rgba(217,226,255,0.06)', marginTop: 12 }}
              />
            ) : enabled ? (
              <AppTotalsSummary />
            ) : (
              <RealtimeOffPlaceholder />
            )}
          </div>

          {/* Slogan ribbon — aligned with the live KPI bar and the app grid's right edge */}
          <div className="shrink-0 hidden md:flex items-stretch">
            <div
              className="flex flex-col justify-center px-8 py-3"
              style={{
                background: '#EB0A1E',
                clipPath: 'polygon(15% 0, 100% 0, 100% 100%, 0% 100%)',
                borderRadius: '0 10px 10px 0',
              }}
            >
              <p className="text-white font-bold uppercase italic text-[11px] leading-tight tracking-wider text-right whitespace-nowrap">
                Stronger Tools<br />Smarter Process<br />Better Results
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
