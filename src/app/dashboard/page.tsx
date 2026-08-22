'use client';

import { PageHero } from '@/components/PageHero';
import { DashboardAppSection } from '@/components/DashboardAppSection';
import { HenkatenKpiBar } from '@/components/HenkatenKpiBar';
import { HenkatenByLineChart } from '@/components/HenkatenByLineChart';
import { HenkatenLineStatusChart } from '@/components/HenkatenLineStatusChart';
import { HenkatenSummaryCards } from '@/components/HenkatenSummaryCards';
import { ProblemProduksiKpiBar } from '@/components/ProblemProduksiKpiBar';
import { ProblemProduksiChart } from '@/components/ProblemProduksiChart';
import { ProblemProduksiSummaryCards } from '@/components/ProblemProduksiSummaryCards';
import { KaizenKpiBar } from '@/components/KaizenKpiBar';
import { KaizenStatusChart } from '@/components/KaizenStatusChart';
import { KaizenSummaryCards } from '@/components/KaizenSummaryCards';
import { VoiceMemberPodium } from '@/components/VoiceMemberPodium';
import { VoiceMemberTable } from '@/components/VoiceMemberTable';
import { VoiceMemberSummaryCards } from '@/components/VoiceMemberSummaryCards';
import { RealtimeOffPlaceholder } from '@/components/RealtimeOffPlaceholder';
import { useRealtimeStore } from '@/context/RealtimeContext';

export default function DashboardPage() {
  const { apps, loading } = useRealtimeStore();

  if (loading) {
    return (
      <>
        <PageHero titleAccent="Dashboard" description="Ringkasan data live dari tiap aplikasi." />
        <main className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-10 lg:px-12 pb-8 sm:pb-10">
          <div className="flex flex-col gap-3 mt-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-xl animate-pulse"
                style={{ background: 'rgba(217,226,255,0.06)' }}
              />
            ))}
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <PageHero titleAccent="Dashboard" description="Ringkasan data live dari tiap aplikasi." />
      <main className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-10 lg:px-12 pb-8 sm:pb-10">
        <DashboardAppSection
          name="Problem Produksi"
          blurb="Data diambil langsung dari aplikasi Problem Produksi — monitoring problem yang menghambat produksi."
        >
          {apps.problemProduksi ? (
            <>
              <ProblemProduksiKpiBar />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-full">
                  <ProblemProduksiChart />
                </div>
                <div className="lg:col-span-1">
                  <ProblemProduksiSummaryCards />
                </div>
              </div>
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>

        <DashboardAppSection
          name="Henkaten"
          blurb="Data diambil langsung dari aplikasi e-Henkaten — Change Point Management."
        >
          {apps.henkaten ? (
            <>
              <HenkatenKpiBar />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-full">
                  <HenkatenByLineChart />
                </div>
                <div className="lg:col-span-1">
                  <HenkatenSummaryCards />
                </div>
              </div>
              <HenkatenLineStatusChart />
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>

        <DashboardAppSection
          name="Voice Member"
          blurb="Data diambil langsung dari aplikasi Voice Member — peringkat pengirim aspirasi terbanyak."
        >
          {apps.voiceMember ? (
            <>
              <VoiceMemberPodium />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-full">
                  <VoiceMemberTable />
                </div>
                <div className="lg:col-span-1">
                  <VoiceMemberSummaryCards />
                </div>
              </div>
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>

        <DashboardAppSection
          name="Kaizen Order Sheet"
          blurb="Data diambil langsung dari aplikasi Kaizen Order Sheet — pencatatan kaizen dan status penyelesaiannya."
        >
          {apps.kaizenOrder ? (
            <>
              <KaizenKpiBar />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="lg:col-span-2 h-full">
                  <KaizenStatusChart />
                </div>
                <div className="lg:col-span-1">
                  <KaizenSummaryCards />
                </div>
              </div>
            </>
          ) : (
            <RealtimeOffPlaceholder />
          )}
        </DashboardAppSection>
      </main>
    </>
  );
}
