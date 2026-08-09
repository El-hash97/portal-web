'use client';

import {
  createContext, useContext, useState, useEffect, useCallback,
  type ReactNode,
} from 'react';

// One on/off flag per dashboard app, so an admin can silence a single
// app's live data (e.g. Voice Member down for maintenance) without
// blacking out the whole dashboard. Keys mirror the sections rendered on
// /dashboard and the tiles in AppTotalsSummary.
export const REALTIME_APP_KEYS = ['problemProduksi', 'henkaten', 'voiceMember', 'kaizenOrder'] as const;
export type RealtimeAppKey = (typeof REALTIME_APP_KEYS)[number];
export type RealtimeAppsState = Record<RealtimeAppKey, boolean>;

const DEFAULT_APPS: RealtimeAppsState = {
  problemProduksi: true,
  henkaten: true,
  voiceMember: true,
  kaizenOrder: true,
};

interface RealtimeStore {
  apps: RealtimeAppsState;
  loading: boolean;
  setAppEnabled: (key: RealtimeAppKey, enabled: boolean) => Promise<boolean>;
}

const RealtimeContext = createContext<RealtimeStore | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [apps, setApps] = useState<RealtimeAppsState>(DEFAULT_APPS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/settings/realtime')
      .then(r => (r.ok ? r.json() : { apps: DEFAULT_APPS }))
      .then(d => setApps({ ...DEFAULT_APPS, ...d.apps }))
      .catch(() => setApps(DEFAULT_APPS))
      .finally(() => setLoading(false));
  }, []);

  const setAppEnabled = useCallback(async (key: RealtimeAppKey, value: boolean): Promise<boolean> => {
    const res = await fetch('/api/settings/realtime', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apps: { [key]: value } }),
    });
    if (!res.ok) return false;
    setApps((prev) => ({ ...prev, [key]: value }));
    return true;
  }, []);

  return (
    <RealtimeContext.Provider value={{ apps, loading, setAppEnabled }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtimeStore(): RealtimeStore {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtimeStore must be used inside <RealtimeProvider>');
  return ctx;
}
