import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Construction,
  HelpCircle,
  History,
  Home,
  Lightbulb,
  Map as MapIcon,
  ParkingSquare,
  PhoneCall,
  Search,
  X,
} from 'lucide-react';
import {
  AppNotification,
  KirTimeSlotQuota,
  MapPinCategory,
  ServiceTicket,
  TicketStage,
  TrafficInfoBanner,
} from '../../types/siperhub';
import { BengkuluMap } from '../BengkuluMap';
import { QrCodeSvg } from '../QrCodeSvg';
import {
  EParkirFlow,
  PerlengkapanJalanFlow,
  PjuFlow,
  UjiKirFlow,
} from './ServiceFlows';

type BottomTab = 'beranda' | 'peta' | 'riwayat' | 'bantuan';
type ActiveServiceFlow = null | 'eparkir' | 'perlengkapan' | 'pju' | 'uji_kir';

interface MobileCitizenAppProps {
  citizenName: string;
  tickets: ServiceTicket[];
  banners: TrafficInfoBanner[];
  notifications: AppNotification[];
  kirSlots: KirTimeSlotQuota[];
  onCreateTicket: (ticket: ServiceTicket) => void;
  onMarkAllRead: () => void;
}

const STAGE_ORDER: TicketStage[] = ['Diterima', 'Survei/Proses', 'Selesai'];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export const MobileCitizenApp: React.FC<MobileCitizenAppProps> = ({
  citizenName,
  tickets,
  banners,
  notifications,
  kirSlots,
  onCreateTicket,
  onMarkAllRead,
}) => {
  const [bottomTab, setBottomTab] = useState<BottomTab>('beranda');
  const [activeFlow, setActiveFlow] = useState<ActiveServiceFlow>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  // Quick tracking state
  const [trackQuery, setTrackQuery] = useState('');
  const [selectedTicketModal, setSelectedTicketModal] = useState<ServiceTicket | null>(null);

  // Mobile map filter state
  const [mapFilter, setMapFilter] = useState<'all' | MapPinCategory>('all');
  const [mapSelectedTicket, setMapSelectedTicket] = useState<ServiceTicket | null>(null);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'all' | TicketStage>('all');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const userTickets = useMemo(
    () => tickets.filter((t) => t.reporterName === citizenName),
    [tickets, citizenName]
  );

  const latestKirTicket = useMemo(
    () => userTickets.find((t) => t.category === 'uji_kir' && t.kir) || null,
    [userTickets]
  );

  const totalRemainingKir = useMemo(
    () => kirSlots.reduce((acc, s) => acc + s.remaining, 0),
    [kirSlots]
  );

  const trackedTicket = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return userTickets[0] || null;
    return (
      userTickets.find(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.kir?.plateNumber.toLowerCase().includes(q) ||
          t.infrastructure?.poleId?.toLowerCase().includes(q)
      ) || null
    );
  }, [userTickets, trackQuery]);

  const mapTickets = useMemo(() => {
    if (mapFilter === 'all') return tickets;
    return tickets.filter((t) => t.pinCategory === mapFilter);
  }, [tickets, mapFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return userTickets;
    return userTickets.filter((t) => t.stage === historyFilter);
  }, [userTickets, historyFilter]);

  const handleOpenNotifications = () => {
    setNotifOpen(true);
    onMarkAllRead();
  };

  const renderStageProgress = (stage: TicketStage) => {
    const activeIdx = STAGE_ORDER.indexOf(stage);
    return (
      <div className="pt-2">
        <div className="grid grid-cols-3 gap-2">
          {STAGE_ORDER.map((step, idx) => {
            const reached = idx <= activeIdx;
            const current = idx === activeIdx;
            return (
              <div key={step} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    reached
                      ? current && step !== 'Selesai'
                        ? 'bg-[#EAB308]'
                        : 'bg-[#0B1F3A]'
                      : 'bg-slate-200'
                  }`}
                />
                <p
                  className={`text-[11px] font-semibold ${
                    reached ? 'text-[#0B1F3A]' : 'text-slate-400'
                  }`}
                >
                  {step}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const currentBanner = banners.length > 0 ? banners[bannerIndex % banners.length] : undefined;

  return (
    <div className="relative flex flex-col w-full max-w-[412px] h-[790px] bg-slate-50 text-slate-900 rounded-[28px] border-[6px] border-[#0B1F3A] shadow-xl overflow-hidden mx-auto">
      {/* Compact Top App Header (52px) */}
      <header className="shrink-0 h-[52px] bg-[#0B1F3A] text-white px-4 flex items-center justify-between z-20">
        <div className="min-w-0">
          <p className="text-[11px] text-amber-300 font-medium leading-none truncate">
            {getTimeGreeting()}, {citizenName}
          </p>
          <p className="font-display text-sm font-bold tracking-tight truncate mt-0.5">
            SIPERHUB Kota Bengkulu
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNotifications}
          className="relative w-11 h-11 -mr-2 flex items-center justify-center rounded-xl text-white hover:bg-white/10 transition-colors"
          aria-label="Notifikasi status tiket"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#EAB308] text-[#0B1F3A] font-mono text-[10px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      </header>

      {/* Scrollable Body Content */}
      <div className="flex-1 overflow-y-auto siperhub-scroll pb-20">
        {activeFlow === 'eparkir' && (
          <EParkirFlow
            citizenName={citizenName}
            onBack={() => setActiveFlow(null)}
            onSubmitTicket={(t) => {
              onCreateTicket(t);
              setTrackQuery(t.id);
            }}
          />
        )}

        {activeFlow === 'perlengkapan' && (
          <PerlengkapanJalanFlow
            citizenName={citizenName}
            onBack={() => setActiveFlow(null)}
            onSubmitTicket={(t) => {
              onCreateTicket(t);
              setTrackQuery(t.id);
            }}
          />
        )}

        {activeFlow === 'pju' && (
          <PjuFlow
            citizenName={citizenName}
            onBack={() => setActiveFlow(null)}
            onSubmitTicket={(t) => {
              onCreateTicket(t);
              setTrackQuery(t.id);
            }}
          />
        )}

        {activeFlow === 'uji_kir' && (
          <UjiKirFlow
            citizenName={citizenName}
            kirSlots={kirSlots}
            onBack={() => setActiveFlow(null)}
            onSubmitTicket={(t) => {
              onCreateTicket(t);
              setTrackQuery(t.id);
            }}
          />
        )}

        {/* BERANDA TAB */}
        {activeFlow === null && bottomTab === 'beranda' && (
          <div className="p-4 space-y-4">
            {/* Pengingat / Status Uji KIR */}
            <div className="rounded-2xl bg-[#0B1F3A] text-white p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-5 h-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-amber-300 truncate">
                    {latestKirTicket?.kir
                      ? `${latestKirTicket.kir.plateNumber} · Antrean Uji KIR`
                      : 'Layanan Uji KIR UPTD PKB'}
                  </p>
                  <p className="text-xs font-semibold text-white truncate">
                    {latestKirTicket?.kir
                      ? `${latestKirTicket.kir.bookingDate} · ${latestKirTicket.kir.timeSlot}`
                      : 'Belum ada riwayat Uji KIR'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFlow('uji_kir')}
                className="shrink-0 h-9 px-3 rounded-lg bg-[#EAB308] text-[#0B1F3A] text-xs font-bold hover:bg-amber-400 transition-colors whitespace-nowrap"
              >
                {latestKirTicket ? 'Booking Lagi' : 'Booking KIR'}
              </button>
            </div>

            {/* Banner Informasi: Rekayasa Lalu Lintas & Kuota Antrean Uji KIR */}
            {currentBanner && (
              <div className="rounded-2xl border border-amber-200 bg-[#FEFCE8] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#0B1F3A]">
                    {currentBanner.kind === 'rekayasa'
                      ? 'Info Rekayasa Lalu Lintas'
                      : 'Kuota Antrean Uji KIR Hari Ini'}
                  </span>
                  <div className="flex items-center gap-1">
                    {banners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBannerIndex(idx)}
                        aria-label={`Lihat banner ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          bannerIndex === idx ? 'w-5 bg-[#0B1F3A]' : 'w-2 bg-amber-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <h3 className="font-display text-sm font-bold text-[#0B1F3A] leading-snug">
                  {currentBanner.title}
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {currentBanner.kind === 'kuota_kir'
                    ? `Tersedia ${totalRemainingKir} dari 60 slot layanan hari ini untuk Uji Berkala, Uji Pertama, dan Mutasi Kendaraan.`
                    : currentBanner.summary}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-600">
                  <span>{currentBanner.corridor}</span>
                  <span className="font-mono font-medium">{currentBanner.effectiveWindow}</span>
                </div>
              </div>
            )}

            {/* 4 Menu Utama (Grid 2x2) */}
            <section aria-labelledby="menu-utama-heading" className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2
                  id="menu-utama-heading"
                  className="font-display text-sm font-bold text-[#0B1F3A]"
                >
                  Layanan Utama Dishub
                </h2>
                <span className="text-[11px] text-slate-500">4 layanan terpadu</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveFlow('eparkir')}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#0B1F3A] active:scale-[0.98] transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F2F6FB] text-[#0B1F3A] flex items-center justify-center mb-2.5">
                    <ParkingSquare className="w-5 h-5" />
                  </div>
                  <p className="font-display text-sm font-bold text-[#0B1F3A]">E-Parkir</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Ajukan titik parkir baru dengan pin lokasi
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFlow('perlengkapan')}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#0B1F3A] active:scale-[0.98] transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FEFCE8] text-[#A16207] flex items-center justify-center mb-2.5">
                    <Construction className="w-5 h-5" />
                  </div>
                  <p className="font-display text-sm font-bold text-[#0B1F3A]">
                    Perlengkapan Jalan
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Usulan & lapor rambu, marka, APILL GPS
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFlow('pju')}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#0B1F3A] active:scale-[0.98] transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FEFCE8] text-[#A16207] flex items-center justify-center mb-2.5">
                    <Lightbulb className="w-5 h-5" />
                  </div>
                  <p className="font-display text-sm font-bold text-[#0B1F3A]">
                    Lapor & Pasang PJU
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Scan QR tiang lampu mati atau pasang baru
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFlow('uji_kir')}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#0B1F3A] active:scale-[0.98] transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F2F6FB] text-[#0B1F3A] flex items-center justify-center mb-2.5">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <p className="font-display text-sm font-bold text-[#0B1F3A]">Booking Uji KIR</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Pilih jadwal kedatangan & E-Ticket QR
                  </p>
                </button>
              </div>
            </section>

            {/* Widget Pelacakan: Cek Status Tiket */}
            <section
              aria-labelledby="tracking-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 id="tracking-heading" className="font-display text-sm font-bold text-[#0B1F3A]">
                  Cek Status Tiket
                </h2>
                <button
                  type="button"
                  onClick={() => setBottomTab('riwayat')}
                  className="text-[11px] font-semibold text-[#0B1F3A] hover:underline"
                >
                  Semua Tiket
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Cari kode tiket, nopol, atau ID tiang..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {userTickets.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrackQuery(t.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      trackedTicket?.id === t.id
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t.id}
                  </button>
                ))}
              </div>

              {trackedTicket ? (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span>{trackedTicket.id}</span>
                    <span>{trackedTicket.updatedAt}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {trackedTicket.title}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {trackedTicket.timeline[trackedTicket.timeline.length - 1]?.note}
                  </p>
                  {renderStageProgress(trackedTicket.stage)}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-2">
                  {userTickets.length === 0
                    ? 'Belum ada riwayat pengajuan atau laporan.'
                    : 'Tiket dengan kata kunci tersebut tidak ditemukan.'}
                </p>
              )}
            </section>
          </div>
        )}

        {/* PETA LAYANAN TAB */}
        {activeFlow === null && bottomTab === 'peta' && (
          <div className="p-4 space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Peta Layanan Kota Bengkulu
              </h2>
              <p className="text-xs text-slate-500">
                Pantau laporan PJU, perlengkapan jalan, dan titik parkir resmi
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'rusak', label: 'Rusak' },
                  { id: 'usulan', label: 'Usulan' },
                  { id: 'selesai', label: 'Selesai' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMapFilter(tab.id)}
                  className={`h-9 rounded-lg text-[11px] font-semibold transition-colors ${
                    mapFilter === tab.id
                      ? 'bg-white text-[#0B1F3A] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <BengkuluMap
              mode="monitoring"
              tickets={mapTickets}
              selectedTicketId={mapSelectedTicket?.id || null}
              onSelectTicket={setMapSelectedTicket}
              onInspectTicket={(t) => setSelectedTicketModal(t)}
              heightClass="h-[400px]"
              zoom={13}
            />

            <div className="flex items-center justify-between text-[11px] text-slate-600 px-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                Rusak
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                Usulan Baru
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                Selesai
              </span>
            </div>
          </div>
        )}

        {/* RIWAYAT TIKET TAB */}
        {activeFlow === null && bottomTab === 'riwayat' && (
          <div className="p-4 space-y-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">Riwayat Tiket</h2>
              <p className="text-xs text-slate-500">
                Seluruh pengajuan layanan & E-Ticket Uji KIR Anda
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70">
              {(['all', 'Diterima', 'Survei/Proses', 'Selesai'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setHistoryFilter(st)}
                  className={`h-9 rounded-lg text-[11px] font-semibold truncate px-1 transition-colors ${
                    historyFilter === st
                      ? 'bg-white text-[#0B1F3A] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st === 'Survei/Proses' ? 'Proses' : st}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredHistory.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center space-y-1.5">
                  <History className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-[#0B1F3A]">Belum ada riwayat</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Riwayat pengajuan E-Parkir, Perlengkapan Jalan, PJU, dan Uji KIR Anda akan tampil di sini setelah membuat laporan baru.
                  </p>
                </div>
              ) : (
                filteredHistory.map((ticket) => (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => setSelectedTicketModal(ticket)}
                    className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#0B1F3A] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                      <span>{ticket.id}</span>
                      <span>{ticket.createdAt}</span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 leading-snug">{ticket.title}</p>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {ticket.address} · {ticket.stage}
                    </p>
                    {renderStageProgress(ticket.stage)}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* PUSAT BANTUAN TAB */}
        {activeFlow === null && bottomTab === 'bantuan' && (
          <div className="p-4 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">Pusat Bantuan</h2>
              <p className="text-xs text-slate-500">
                Informasi layanan resmi Dinas Perhubungan Kota Bengkulu
              </p>
            </div>

            <div className="rounded-2xl bg-[#0B1F3A] text-white p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-300">
                <PhoneCall className="w-4 h-4" />
                <span className="text-xs font-bold">Posko Siaga PJU & APILL 24 Jam</span>
              </div>
              <p className="font-mono text-lg font-bold tracking-tight">(0736) 512-099 / 112</p>
              <p className="text-xs text-slate-300">
                Kantor Dishub: Jl. Letjen Suprapto No. 18, Kota Bengkulu · UPTD PKB: Jl. Adam Malik, Pagar Dewa
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xs font-bold text-slate-800">
                Pertanyaan Umum & Persyaratan
              </h3>
              {[
                {
                  q: 'Syarat pengajuan titik E-Parkir baru?',
                  a: 'Siapkan foto tampak depan lokasi lahan parkir, pin koordinat peta, dan surat permohonan/rekomendasi kelurahan dalam format PDF atau JPG.',
                },
                {
                  q: 'Cara lapor lampu PJU mati tanpa tahu ID tiang?',
                  a: 'Gunakan fitur Scan QR Code pada stiker tiang PJU, atau pilih titik lokasi pada peta layanan agar petugas dapat melacak nomor gardu terdekat.',
                },
                {
                  q: 'Dokumen yang dibawa saat Booking Uji KIR?',
                  a: 'Tunjukkan E-Ticket QR dari aplikasi, STNK asli, dan Kartu Uji/BLUE elektronik sebelumnya pada petugas lajur UPTD PKB.',
                },
              ].map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1"
                >
                  <p className="text-xs font-bold text-[#0B1F3A]">{faq.q}</p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fixed Bottom Navigation (4 destinations, 62px height) */}
      <nav
        aria-label="Navigasi aplikasi mobile"
        className="absolute bottom-0 left-0 right-0 h-[62px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center z-30"
      >
        {(
          [
            { id: 'beranda', label: 'Beranda', Icon: Home },
            { id: 'peta', label: 'Peta Layanan', Icon: MapIcon },
            { id: 'riwayat', label: 'Riwayat Tiket', Icon: History },
            { id: 'bantuan', label: 'Pusat Bantuan', Icon: HelpCircle },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = bottomTab === id && activeFlow === null;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveFlow(null);
                setBottomTab(id);
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#0B1F3A]' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className={`text-[10px] tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Notification Drawer */}
      {notifOpen && (
        <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl max-h-[75%] flex flex-col overflow-hidden">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto my-2.5" />
            <div className="px-4 pb-2.5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                Notifikasi Status Tiket
              </h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 overflow-y-auto siperhub-scroll">
              {notifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center space-y-1">
                  <Bell className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-[#0B1F3A]">Belum ada notifikasi</p>
                  <p className="text-[11px] text-slate-500">
                    Notifikasi status tiket akan muncul setelah Anda membuat pengajuan atau laporan.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                      <span>{n.ticketId}</span>
                      <span>{n.timestamp}</span>
                    </div>
                    <p className="text-xs font-bold text-[#0B1F3A]">{n.title}</p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ticket Detail Bottom Sheet (including E-Ticket QR for Uji KIR) */}
      {selectedTicketModal && (
        <div className="absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl max-h-[82%] flex flex-col overflow-hidden">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto my-2.5" />
            <div className="px-4 pb-3 flex items-center justify-between border-b border-slate-100">
              <div>
                <p className="font-mono text-[11px] text-slate-500">{selectedTicketModal.id}</p>
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  {selectedTicketModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicketModal(null)}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup detail tiket"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto siperhub-scroll text-xs">
              {renderStageProgress(selectedTicketModal.stage)}

              <p className="text-slate-600 leading-relaxed">{selectedTicketModal.description}</p>

              {selectedTicketModal.kir && (
                <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3 bg-slate-50">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0B1F3A]">E-Ticket Antrean KIR</span>
                    <span className="font-mono font-bold text-[#0B1F3A]">
                      {selectedTicketModal.kir.queueCode}
                    </span>
                  </div>
                  <div className="flex justify-center bg-white p-2.5 rounded-xl border border-slate-200">
                    <QrCodeSvg
                      value={`${selectedTicketModal.id}|${selectedTicketModal.kir.queueCode}`}
                      size={120}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Jadwal</span>
                      <p className="font-mono font-semibold text-slate-900">
                        {selectedTicketModal.kir.bookingDate} · {selectedTicketModal.kir.timeSlot}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Hasil Alat Uji</span>
                      <p className="font-semibold text-slate-900">
                        {selectedTicketModal.kir.inspection.result}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="font-bold text-[#0B1F3A]">Riwayat Progres</p>
                {selectedTicketModal.timeline.map((ev, i) => (
                  <div key={i} className="border-b border-slate-100 pb-2 last:border-none">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                      <span className="font-semibold text-[#0B1F3A]">{ev.stage}</span>
                      <span>{ev.timestamp}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{ev.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
