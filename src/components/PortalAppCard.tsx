'use client';

import Image from 'next/image';
import {
  Wrench, FileEdit, ClipboardList, TrendingUp, Mic, AlertTriangle, FileCheck2, ArrowUpRight,
} from 'lucide-react';
import type { App } from '@/lib/types';
import { ICON_MAP } from '@/lib/constants';
import { GradientBars } from '@/components/ui/gradient-bars-background';

interface PortalAppCardProps {
  app: App;
  index: number;
}

/* Icon + short blurb matched to the reference design, keyed by app name.
   Falls back to the app's own icon/kategori for anything added later. Each
   app gets its own accent color (icon, icon badge, border, hover ring,
   "Open" link) and its own photo background (from assets/backgrounds/) so
   the grid reads as varied rather than one flat tint. */
const DEFAULT_ICON_COLOR = 'rgba(217,226,255,0.9)';

const CARD_META: Record<string, { icon: typeof FileEdit; blurb: string; color: string; bg: string }> = {
  'e-Henkaten':          { icon: FileEdit,      blurb: 'Change Point Management',          color: '#EB0A1E', bg: '/backgrounds/card-e-henkaten.jpeg' },
  'Form BNF':            { icon: ClipboardList, blurb: 'Problem Report (PDF)',              color: '#3B82F6', bg: '/backgrounds/card-form-bnf.jpeg' },
  'Kaizen Order Sheet':  { icon: TrendingUp,     blurb: 'Kaizen Activity Management',        color: '#10B981', bg: '/backgrounds/card-kaizen-order.jpeg' },
  'Voice Member':        { icon: Mic,            blurb: 'Aspirasi & Keluhan',                color: '#A855F7', bg: '/backgrounds/card-voice-member.jpeg' },
  'Problem Produksi':    { icon: AlertTriangle,  blurb: 'Real-time Monitoring & Tracking',   color: '#F97316', bg: '/backgrounds/card-problem-produksi.jpeg' },
  'Rekap Laporan 5W':    { icon: FileCheck2,     blurb: '5W Analysis & Report',              color: '#0EA5E9', bg: '/backgrounds/card-recap-report.jpeg' },
};

export function PortalAppCard({ app, index }: PortalAppCardProps) {
  const meta = CARD_META[app.nama];
  const Icon = meta?.icon ?? ICON_MAP[app.icon] ?? ICON_MAP.box;
  const blurb = meta?.blurb ?? app.kategori;
  const color = meta?.color ?? DEFAULT_ICON_COLOR;
  const bg = meta?.bg;
  const inMaintenance = app.maintenance ?? false;
  const hasLink = !!app.link && app.link !== '#';
  const number = String(index + 1).padStart(2, '0');

  // Maintenance always reads as amber (a real status signal); otherwise the
  // app's own accent drives both the idle border and its hover brightening.
  const accent = inMaintenance ? '#F59E0B' : color;
  const cssVars = {
    '--card-accent': accent,
    '--card-accent-border': `${accent}8c`,
  } as React.CSSProperties;

  const body = (
    <div className="snake-border-content relative overflow-hidden p-6 h-full flex flex-col items-center justify-center text-center transition-transform duration-300 group-hover:scale-[1.02]">
      {bg && (
        <>
          <Image
            src={bg}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, 50vw"
            className="object-cover object-center"
          />
          {/* Scrim: keeps icon/text legible, eases up slightly on hover so
              the photo reads through a bit more. */}
          <div
            className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-85"
            style={{ background: 'linear-gradient(180deg, rgba(3,13,37,0.32) 0%, rgba(3,13,37,0.86) 66%, rgba(3,13,37,0.95) 100%)' }}
          />
        </>
      )}
      <GradientBars
        numBars={7}
        gradientFrom="rgb(12, 1, 60)"
        gradientTo="transparent"
        animationDuration={2 + index * 0.15}
        className="opacity-45 transition-opacity duration-300 group-hover:opacity-70"
      />
      <span
        className="absolute top-3.5 left-4 text-white rounded-full w-6 h-6 flex items-center justify-center font-display text-[10px] font-bold z-10"
        style={{ background: inMaintenance ? '#F59E0B' : '#EB0A1E' }}
      >
        {number}
      </span>

      {inMaintenance && (
        <span
          className="absolute top-3.5 right-4 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded z-10"
          style={{ color: '#F59E0B', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)' }}
        >
          <Wrench size={9} /> Maintenance
        </span>
      )}

      <div className="relative z-10 flex flex-col items-center">
        <span
          className="w-14 h-14 rounded-xl flex items-center justify-center mb-3.5"
          style={{ background: `${color}1f`, border: `1px solid ${color}40` }}
        >
          <Icon size={26} style={{ color }} />
        </span>

        <h3 className="font-mono-label text-[13px] font-bold uppercase tracking-wide mb-1.5" style={{ color: 'rgba(217,226,255,0.95)' }}>
          {app.nama}
        </h3>
        <p className="text-[11.5px] leading-snug mb-4" style={{ color: 'rgba(217,226,255,0.42)' }}>
          {blurb}
        </p>

        <div
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide transition-all duration-200 group-hover:gap-2"
          style={{ color: inMaintenance ? '#F59E0B' : hasLink ? color : 'rgba(217,226,255,0.25)' }}
        >
          {inMaintenance ? 'Maintenance' : hasLink ? 'Open' : 'Link Belum Diisi'}
          {!inMaintenance && hasLink && (
            <ArrowUpRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          )}
        </div>
      </div>
    </div>
  );

  const cardClass = 'relative group snake-border-card h-48 sm:h-52';

  if (inMaintenance) {
    return (
      <div className={cardClass} style={cssVars} title="Sedang dalam maintenance">
        {body}
      </div>
    );
  }

  if (!hasLink) {
    return (
      <div className={cardClass} style={cssVars} title="Link belum diisi">
        {body}
      </div>
    );
  }

  return (
    <a
      href={`/go/${app.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cardClass}
      style={cssVars}
    >
      {body}
    </a>
  );
}
