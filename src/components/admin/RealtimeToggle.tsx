'use client';

import { useState } from 'react';
import { Wifi, WifiOff, Loader2, AlertTriangle, FileEdit, Mic, TrendingUp, type LucideIcon } from 'lucide-react';
import { useRealtimeStore, type RealtimeAppKey } from '@/context/RealtimeContext';

/* Same icon + accent color per app as AppTotalsSummary / PortalAppCard, so
   this settings list reads as the same visual language as the rest of the
   portal, just listing controls instead of numbers. */
const APPS: { key: RealtimeAppKey; label: string; icon: LucideIcon; color: string }[] = [
  { key: 'problemProduksi', label: 'Problem Produksi',    icon: AlertTriangle, color: '#F97316' },
  { key: 'henkaten',        label: 'e-Henkaten',          icon: FileEdit,      color: '#EB0A1E' },
  { key: 'voiceMember',     label: 'Voice Member',        icon: Mic,           color: '#A855F7' },
  { key: 'kaizenOrder',     label: 'Kaizen Order Sheet',  icon: TrendingUp,    color: '#10B981' },
];

function AppRealtimeRow({ appKey, label, icon: Icon, color }: { appKey: RealtimeAppKey; label: string; icon: LucideIcon; color: string }) {
  const { apps, setAppEnabled } = useRealtimeStore();
  const enabled = apps[appKey];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    setSaving(true);
    setError(null);
    const ok = await setAppEnabled(appKey, !enabled);
    if (!ok) setError('Gagal menyimpan pengaturan. Coba lagi.');
    setSaving(false);
  }

  return (
    <div
      className="rounded-xl px-5 py-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <div className="flex items-start gap-3">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${color}1f`, color, border: `1px solid ${color}40` }}
        >
          <Icon size={17} />
        </span>
        <div>
          <p className="text-[14px] font-bold tracking-tight" style={{ color: 'rgba(255,255,255,0.9)' }}>
            {label}
          </p>
          <p className="text-[12.5px] mt-0.5 leading-relaxed" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {enabled
              ? 'Dashboard menampilkan data live aplikasi ini.'
              : 'Data live dimatikan. KPI & chart aplikasi ini diganti placeholder.'}
          </p>
          {error && (
            <p className="text-[12px] mt-1.5 font-medium" style={{ color: '#EB0A1E' }}>
              {error}
            </p>
          )}
        </div>
      </div>

      <button
        onClick={handleToggle}
        disabled={saving}
        className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-[12.5px] font-bold text-white transition-opacity disabled:opacity-60"
        style={enabled
          ? { background: '#EB0A1E' }
          : { background: '#1D8A56' }
        }
        title={enabled ? 'Matikan real-time data' : 'Hidupkan real-time data'}
      >
        {saving ? <Loader2 size={14} className="animate-spin" /> : enabled ? <WifiOff size={14} /> : <Wifi size={14} />}
        {saving ? 'Menyimpan...' : enabled ? 'Matikan' : 'Hidupkan'}
      </button>
    </div>
  );
}

export function RealtimeToggle() {
  return (
    <div className="flex flex-col gap-3">
      {APPS.map((app) => (
        <AppRealtimeRow key={app.key} appKey={app.key} label={app.label} icon={app.icon} color={app.color} />
      ))}
    </div>
  );
}
