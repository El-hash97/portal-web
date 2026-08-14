'use client';

import Image from 'next/image';
import { useAppStore } from '@/context/AppContext';
import { PortalAppCard } from '@/components/PortalAppCard';
import { Box } from 'lucide-react';

export function HeroSection() {
  const { apps } = useAppStore();
  const activeApps = apps.filter(a => a.aktif);

  return (
    <section className="relative">
      {/* Hero banner — factory floor photo behind the headline. min-h keeps
          the photo readable on both short mobile content and wide desktop. */}
      <div className="relative overflow-hidden px-4 sm:px-10 lg:px-12 pt-8 sm:pt-12 pb-10 sm:pb-14 min-h-[340px] sm:min-h-[420px] flex items-center">
        <Image
          src="/backgrounds/hero-section.jpeg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Scrim so the headline stays readable over the photo, fading into
            the page background at the bottom. */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, rgba(1,5,24,0.45) 0%, rgba(1,5,40,0.72) 55%, #010528 100%)',
          }}
        />
        <div className="absolute inset-0 v2-radial-glow pointer-events-none" />

        {/* Hero headline */}
        <div className="relative w-full max-w-3xl mx-auto text-center">
          <h1
            className="font-display uppercase tracking-wide mb-3"
            style={{
              fontSize: 'clamp(32px, 8vw, 64px)',
              fontWeight: 700,
              color: '#d9e2ff',
              lineHeight: 1.05,
              textShadow: '0 0 24px rgba(255,180,170,0.35)',
            }}
          >
            Casting <span style={{ color: '#EB0A1E' }}>Tools</span>
          </h1>
          <p
            className="font-display italic mb-3"
            style={{
              fontSize: 'clamp(15px, 3vw, 26px)',
              fontWeight: 500,
              letterSpacing: '0.06em',
              color: '#b9c7e4',
            }}
          >
            One Door. All Tools. Better Tomorrow.
          </p>
          <p className="text-[12px] sm:text-[13px] max-w-xl mx-auto leading-relaxed px-2" style={{ color: 'rgba(217,226,255,0.5)' }}>
            Integrated Digital Platform for Casting Division <br className="hidden sm:block" />
            Driving Efficiency, Quality and Continuous Improvement.
          </p>
        </div>
      </div>

      {/* App grid */}
      <div id="apps-grid" className="relative max-w-6xl mx-auto scroll-mt-20 px-4 sm:px-10 lg:px-12 pt-6 sm:pt-8 pb-4">
        {activeApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Box size={40} className="mb-4" style={{ color: 'rgba(217,226,255,0.2)' }} />
            <h3 className="text-lg font-bold mb-2" style={{ color: 'rgba(217,226,255,0.8)' }}>Belum Ada Aplikasi</h3>
            <p className="text-[13px]" style={{ color: 'rgba(217,226,255,0.35)' }}>Admin belum mengaktifkan aplikasi apapun.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {activeApps.map((app, i) => (
              <PortalAppCard key={app.id} app={app} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
