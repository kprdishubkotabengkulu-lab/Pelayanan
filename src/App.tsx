import React, { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Monitor, Smartphone } from 'lucide-react';
import {
  AppNotification,
  AuthMeta,
  GoogleUser,
  KirInspectionMetrics,
  KirTimeSlotQuota,
  LatLng,
  OfficerAccount,
  ServiceTicket,
  TrafficInfoBanner,
} from './types/siperhub';
import {
  INITIAL_KIR_SLOTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TICKETS,
  INITIAL_TRAFFIC_BANNERS,
} from './data/bengkuluData';
import { siperhubApi } from './services/api';
import { CitizenGoogleLoginView } from './components/auth/CitizenGoogleLoginView';
import { MobileCitizenApp } from './components/mobile/MobileCitizenApp';
import { PublicComplaintPortal } from './components/public/PublicComplaintPortal';
import { OfficerAuthGate } from './components/dashboard/OfficerAuthGate';
import { AdminDashboard } from './components/dashboard/AdminDashboard';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

type WorkspaceMode = 'mobile' | 'dashboard';

const DEFAULT_AUTH_META: AuthMeta = {
  hasClaimedAdmin: false,
  envPasscodeConfigured: false,
  activeOfficerCount: 0,
  maxActiveOfficers: 12,
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('mobile');
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);

  // Public real-time synced state
  const [tickets, setTickets] = useState<ServiceTicket[]>(INITIAL_TICKETS);
  const [trafficInfos, setTrafficInfos] = useState<TrafficInfoBanner[]>(INITIAL_TRAFFIC_BANNERS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [kirSlots, setKirSlots] = useState<KirTimeSlotQuota[]>(INITIAL_KIR_SLOTS);
  const [authMeta, setAuthMeta] = useState<AuthMeta>(DEFAULT_AUTH_META);
  const [actionError, setActionError] = useState<string | null>(null);

  // Officer session state held strictly in memory (no localStorage/sessionStorage)
  const [officerToken, setOfficerToken] = useState<string | null>(null);
  const [currentOfficer, setCurrentOfficer] = useState<OfficerAccount | null>(null);
  const [officers, setOfficers] = useState<OfficerAccount[]>([]);
  const [activeOfficerCount, setActiveOfficerCount] = useState(0);
  const [maxActiveOfficers, setMaxActiveOfficers] = useState(12);
  const [allTrafficInfos, setAllTrafficInfos] = useState<TrafficInfoBanner[]>(
    INITIAL_TRAFFIC_BANNERS
  );

  const handleGoogleLogin = (user: GoogleUser) => {
    setGoogleUser(user);
    setNotifications([]);
    setWorkspaceMode('mobile');
  };

  const handleGoogleLogout = () => {
    setGoogleUser(null);
    setNotifications([]);
    setWorkspaceMode('mobile');
  };

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Hydrate initial public state + subscribe to Server-Sent Events for real-time updates
  useEffect(() => {
    let active = true;

    siperhubApi
      .getPublicState()
      .then((data) => {
        if (!active) return;
        setTickets(data.tickets);
        setTrafficInfos(data.trafficInfos);
        setKirSlots(data.kirSlots);
        setAuthMeta(data.authMeta);
      })
      .catch(() => {
        // Initial fallback constants remain active if backend is still warming up
      });

    const source = new EventSource('/api/stream');

    const handleConnected = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as {
          trafficInfos?: TrafficInfoBanner[];
          tickets?: ServiceTicket[];
          kirSlots?: KirTimeSlotQuota[];
        };
        if (Array.isArray(data.trafficInfos)) setTrafficInfos(data.trafficInfos);
        if (Array.isArray(data.tickets)) setTickets(data.tickets);
        if (Array.isArray(data.kirSlots)) setKirSlots(data.kirSlots);
      } catch {
        // ignore malformed SSE frame
      }
    };

    const handleTrafficUpdated = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { trafficInfos?: TrafficInfoBanner[] };
        if (Array.isArray(data.trafficInfos)) {
          setTrafficInfos(data.trafficInfos);
        }
      } catch {
        // ignore malformed SSE frame
      }
    };

    const handleTicketsUpdated = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as {
          tickets?: ServiceTicket[];
          kirSlots?: KirTimeSlotQuota[];
        };
        if (Array.isArray(data.tickets)) setTickets(data.tickets);
        if (Array.isArray(data.kirSlots)) setKirSlots(data.kirSlots);
      } catch {
        // ignore malformed SSE frame
      }
    };

    source.addEventListener('connected', handleConnected as EventListener);
    source.addEventListener('traffic:updated', handleTrafficUpdated as EventListener);
    source.addEventListener('tickets:updated', handleTicketsUpdated as EventListener);

    return () => {
      active = false;
      source.close();
    };
  }, []);

  const loadOfficerWorkspace = useCallback(async (token: string) => {
    try {
      const [officerRes, trafficRes, statusRes] = await Promise.all([
        siperhubApi.listOfficers(token),
        siperhubApi.listAllTrafficInfos(token),
        siperhubApi.getAuthStatus(),
      ]);
      setOfficers(officerRes.officers);
      setActiveOfficerCount(officerRes.activeCount);
      setMaxActiveOfficers(officerRes.maxActive);
      setAllTrafficInfos(trafficRes.trafficInfos);
      setAuthMeta(statusRes);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memuat ruang kerja petugas.');
    }
  }, []);

  const handleAuthenticated = async (token: string, officer: OfficerAccount) => {
    setActionError(null);
    setOfficerToken(token);
    setCurrentOfficer(officer);
    await loadOfficerWorkspace(token);
  };

  const handleLogout = () => {
    setOfficerToken(null);
    setCurrentOfficer(null);
    setOfficers([]);
    siperhubApi
      .getAuthStatus()
      .then((meta) => setAuthMeta(meta))
      .catch(() => {});
  };

  const handleOfficersChanged = (nextOfficers: OfficerAccount[], nextActiveCount: number) => {
    setOfficers(nextOfficers);
    setActiveOfficerCount(nextActiveCount);
    setAuthMeta((prev) => ({
      ...prev,
      activeOfficerCount: nextActiveCount,
    }));
  };

  const handleTrafficInfosChanged = (all: TrafficInfoBanner[]) => {
    setAllTrafficInfos(all);
    setTrafficInfos(all.filter((item) => item.published !== false));
  };

  const pushTicketNotification = (ticket: ServiceTicket, titlePrefix: string, message: string) => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ticketId: ticket.id,
        title: `${titlePrefix} — ${ticket.id}`,
        message,
        timestamp: 'Baru saja',
        read: false,
      },
      ...prev,
    ]);
  };

  // Mobile Citizen App service submission (no login required, persisted to server + SSE)
  const handleCreateTicket = async (draftTicket: ServiceTicket) => {
    setActionError(null);
    try {
      const res = await siperhubApi.submitPublicTicket({
        category: draftTicket.category,
        title: draftTicket.title,
        description: draftTicket.description,
        address: draftTicket.address,
        district: draftTicket.district,
        coordinates: draftTicket.coordinates,
        pinCategory: draftTicket.pinCategory === 'selesai' ? 'usulan' : draftTicket.pinCategory,
        reporterName: draftTicket.reporterName,
        reporterPhone: draftTicket.reporterPhone,
        complaintPhotoUrl: draftTicket.complaintPhotoUrl,
        eparkir: draftTicket.eparkir,
        infrastructure: draftTicket.infrastructure,
        kir: draftTicket.kir,
      });

      setTickets((prev) => {
        const filtered = prev.filter((t) => t.id !== res.ticket.id);
        return [res.ticket, ...filtered];
      });
      setKirSlots(res.kirSlots);
      pushTicketNotification(
        res.ticket,
        'Tiket Diterima',
        `${res.ticket.title} telah masuk sistem pelayanan Dishub Kota Bengkulu.`
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan layanan.');
    }
  };

  // Public Complaint Portal submission (no login required, persisted to server + SSE)
  const handleSubmitPublicComplaint = async (payload: {
    title: string;
    description: string;
    address: string;
    district: string;
    reporterName: string;
    reporterPhone?: string;
    coordinates: LatLng;
    pinCategory: 'rusak' | 'usulan';
    complaintPhotoUrl?: string;
  }): Promise<ServiceTicket> => {
    setActionError(null);
    const res = await siperhubApi.submitPublicTicket({
      category: 'pengaduan_umum',
      ...payload,
    });
    setTickets((prev) => {
      const filtered = prev.filter((t) => t.id !== res.ticket.id);
      return [res.ticket, ...filtered];
    });
    pushTicketNotification(
      res.ticket,
      'Pengaduan Publik Masuk',
      `${res.ticket.title} di ${res.ticket.address} telah ditandai di peta.`
    );
    return res.ticket;
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleOfficerSessionError = (err: unknown, fallbackMessage: string) => {
    const message = err instanceof Error ? err.message : fallbackMessage;
    setActionError(message);
    if (message.toLowerCase().includes('autentikasi') || message.toLowerCase().includes('sesi')) {
      handleLogout();
    }
  };

  const handleAssignOfficer = async (
    ticketId: string,
    officerName: string,
    officerUnit: string
  ) => {
    if (!officerToken) return;
    setActionError(null);
    try {
      const res = await siperhubApi.assignOfficer(officerToken, ticketId, officerName, officerUnit);
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
      pushTicketNotification(
        res.ticket,
        'Penugasan Teknisi',
        `${officerName} (${officerUnit}) ditugaskan menuju lokasi laporan.`
      );
    } catch (err) {
      handleOfficerSessionError(err, 'Gagal menugaskan teknisi lapangan.');
    }
  };

  const handleUpdateBeforeAfter = async (
    ticketId: string,
    beforeUrl: string | undefined,
    afterUrl: string | undefined,
    markDone: boolean
  ) => {
    if (!officerToken) return;
    setActionError(null);
    try {
      const res = await siperhubApi.updateBeforeAfter(
        officerToken,
        ticketId,
        beforeUrl,
        afterUrl,
        markDone
      );
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
    } catch (err) {
      handleOfficerSessionError(err, 'Gagal memperbarui dokumentasi Before-After.');
    }
  };

  const handleVerifyEparkir = async (
    ticketId: string,
    status: 'Berkas Lengkap' | 'Perlu Revisi' | 'Disetujui',
    notes: string
  ) => {
    if (!officerToken) return;
    setActionError(null);
    try {
      const res = await siperhubApi.verifyEparkir(officerToken, ticketId, status, notes);
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
    } catch (err) {
      handleOfficerSessionError(err, 'Gagal menyimpan verifikasi E-Parkir.');
    }
  };

  const handleSaveKirInspection = async (
    ticketId: string,
    inspection: KirInspectionMetrics
  ) => {
    if (!officerToken) return;
    setActionError(null);
    try {
      const res = await siperhubApi.saveKirInspection(officerToken, ticketId, inspection);
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? res.ticket : t)));
    } catch (err) {
      handleOfficerSessionError(err, 'Gagal menyimpan hasil alat uji KIR.');
    }
  };

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      libraries={['marker']}
      language="id"
      region="ID"
    >
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setWorkspaceMode('mobile');
              }}
              className="font-display text-xl font-extrabold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
            >
              SIPERHUB
            </a>

            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setWorkspaceMode('mobile')}
                className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'mobile'
                    ? 'text-[#0B1F3A] font-semibold underline underline-offset-8'
                    : ''
                }`}
              >
                Halaman Publik & Mobile
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('dashboard')}
                className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'dashboard'
                    ? 'text-[#0B1F3A] font-semibold underline underline-offset-8'
                    : ''
                }`}
              >
                Dashboard Petugas
              </button>
              <a
                href="#pengaduan-publik"
                onClick={() => setWorkspaceMode('mobile')}
                className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Pengaduan & Peta
              </a>
              <a
                href="#info-rekayasa"
                onClick={() => setWorkspaceMode('mobile')}
                className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Rekayasa Lalin
              </a>
            </nav>

            <div className="shrink-0 flex items-center gap-3">
              {googleUser && workspaceMode === 'mobile' && (
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] whitespace-nowrap shrink-0"
                >
                  Ganti Akun
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setWorkspaceMode(workspaceMode === 'mobile' ? 'dashboard' : 'mobile')
                }
                className="px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122D52] transition-colors whitespace-nowrap shrink-0"
              >
                {workspaceMode === 'mobile'
                  ? officerToken
                    ? 'Dashboard Petugas'
                    : 'Login Petugas'
                  : googleUser
                  ? 'Halaman Utama'
                  : 'Halaman Login'}
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Mode Switcher Toolbar below header (shown after Google login or in officer dashboard) */}
        {(googleUser || workspaceMode === 'dashboard') && (
          <section className="max-w-[1440px] w-full mx-auto px-4 md:px-6 pt-6 pb-2 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0B1F3A]">
                Dinas Perhubungan Kota Bengkulu
              </p>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0B1F3A] text-balance mt-0.5">
                Sistem Pelayanan Perhubungan Terpadu
              </h1>
            </div>

            <div
              role="tablist"
              aria-label="Pilih Tampilan Antarmuka"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'mobile'}
                onClick={() => setWorkspaceMode('mobile')}
                className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'mobile'
                    ? 'bg-[#0B1F3A] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0B1F3A]'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Portal Publik & Mobile (Tanpa Login)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'dashboard'}
                onClick={() => setWorkspaceMode('dashboard')}
                className={`h-10 px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'dashboard'
                    ? 'bg-[#0B1F3A] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0B1F3A]'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>Dashboard Petugas & Rekayasa Lalin</span>
              </button>
            </div>
          </section>
        )}

        {actionError && (
          <div className="max-w-[1440px] w-full mx-auto px-4 md:px-6 pt-2">
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 flex items-center justify-between gap-4 text-xs text-red-800">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="font-semibold underline shrink-0"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Main Stage */}
        <main className="max-w-[1440px] w-full mx-auto px-4 md:px-6 py-4 flex-1">
          {workspaceMode === 'mobile' ? (
            !googleUser ? (
              <CitizenGoogleLoginView
                onGoogleLogin={handleGoogleLogin}
                onOpenOfficerLogin={() => setWorkspaceMode('dashboard')}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Mobile Citizen App Frame */}
                <div className="lg:col-span-5 flex justify-center">
                  <MobileCitizenApp
                    citizenName={googleUser.name}
                    tickets={tickets}
                    banners={trafficInfos}
                    notifications={notifications}
                    kirSlots={kirSlots}
                    onCreateTicket={handleCreateTicket}
                    onMarkAllRead={handleMarkAllRead}
                  />
                </div>

                {/* Public Complaint & Real-Time Traffic Engineering Feed */}
                <div id="pengaduan-publik" className="lg:col-span-7 flex flex-col">
                  <div id="info-rekayasa">
                    <PublicComplaintPortal
                      citizenName={googleUser.name}
                      tickets={tickets}
                      trafficInfos={trafficInfos}
                      onSubmitComplaint={handleSubmitPublicComplaint}
                      onOpenDashboard={() => setWorkspaceMode('dashboard')}
                    />
                  </div>
                </div>
              </div>
            )
          ) : !officerToken || !currentOfficer ? (
            <div id="peta-sinkron" className="py-4">
              <OfficerAuthGate
                authMeta={authMeta}
                onAuthenticated={handleAuthenticated}
                onBackToPublic={() => setWorkspaceMode('mobile')}
              />
            </div>
          ) : (
            <div id="peta-sinkron">
              <AdminDashboard
                token={officerToken}
                currentOfficer={currentOfficer}
                officers={officers}
                activeOfficerCount={activeOfficerCount}
                maxActiveOfficers={maxActiveOfficers}
                allTrafficInfos={allTrafficInfos}
                tickets={tickets}
                onOfficersChanged={handleOfficersChanged}
                onTrafficInfosChanged={handleTrafficInfosChanged}
                onLogout={handleLogout}
                onAssignOfficer={handleAssignOfficer}
                onUpdateBeforeAfter={handleUpdateBeforeAfter}
                onVerifyEparkir={handleVerifyEparkir}
                onSaveKirInspection={handleSaveKirInspection}
              />
            </div>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white mt-8">
          <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>SIPERHUB · Dinas Perhubungan Kota Bengkulu</span>
            <span>Layanan E-Parkir · Perlengkapan Jalan · PJU · Uji KIR · Pengaduan Publik</span>
          </div>
        </footer>
      </div>
    </APIProvider>
  );
}
