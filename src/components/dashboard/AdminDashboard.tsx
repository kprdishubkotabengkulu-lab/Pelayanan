import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Camera,
  CheckCircle2,
  Construction,
  Download,
  FileCheck2,
  Filter,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  ParkingSquare,
  Search,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  KirInspectionMetrics,
  MapPinCategory,
  OfficerAccount,
  ServiceTicket,
  TicketStage,
  TrafficInfoBanner,
} from '../../types/siperhub';
import { FIELD_OFFICERS } from '../../data/bengkuluData';
import { siperhubApi } from '../../services/api';
import { BengkuluMap } from '../BengkuluMap';
import { TrafficManagementPanel } from './TrafficManagementPanel';
import { OfficerAccountsPanel } from './OfficerAccountsPanel';

type DashboardSection =
  | 'peta_operasional'
  | 'rekayasa_lalin'
  | 'teknisi_lapangan'
  | 'verifikasi_parkir'
  | 'uji_kir'
  | 'akun_petugas';

interface AdminDashboardProps {
  token: string;
  currentOfficer: OfficerAccount;
  officers: OfficerAccount[];
  activeOfficerCount: number;
  maxActiveOfficers: number;
  allTrafficInfos: TrafficInfoBanner[];
  tickets: ServiceTicket[];
  onOfficersChanged: (officers: OfficerAccount[], activeCount: number) => void;
  onTrafficInfosChanged: (all: TrafficInfoBanner[]) => void;
  onLogout: () => void;
  onAssignOfficer: (ticketId: string, officerName: string, officerUnit: string) => void;
  onUpdateBeforeAfter: (
    ticketId: string,
    beforeUrl: string | undefined,
    afterUrl: string | undefined,
    markDone: boolean
  ) => void;
  onVerifyEparkir: (
    ticketId: string,
    status: 'Berkas Lengkap' | 'Perlu Revisi' | 'Disetujui',
    notes: string
  ) => void;
  onSaveKirInspection: (ticketId: string, inspection: KirInspectionMetrics) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  token,
  currentOfficer,
  officers,
  activeOfficerCount,
  maxActiveOfficers,
  allTrafficInfos,
  tickets,
  onOfficersChanged,
  onTrafficInfosChanged,
  onLogout,
  onAssignOfficer,
  onUpdateBeforeAfter,
  onVerifyEparkir,
  onSaveKirInspection,
}) => {
  const [section, setSection] = useState<DashboardSection>('peta_operasional');
  const [pinFilter, setPinFilter] = useState<'all' | MapPinCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets[0]?.id || null
  );
  const [drawerTicket, setDrawerTicket] = useState<ServiceTicket | null>(null);

  // Eparkir modal notes
  const [eparkirNotes, setEparkirNotes] = useState('');

  // Before-After working drafts inside drawer
  const [draftBeforeUrl, setDraftBeforeUrl] = useState<string | undefined>(undefined);
  const [draftAfterUrl, setDraftAfterUrl] = useState<string | undefined>(undefined);
  const [beforeFileName, setBeforeFileName] = useState('');
  const [afterFileName, setAfterFileName] = useState('');
  const [selectedOfficerIdx, setSelectedOfficerIdx] = useState(0);

  // KIR bench inspection draft
  const [kirDraft, setKirDraft] = useState<KirInspectionMetrics | null>(null);

  // Ubah Password modal state
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const openPasswordModal = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwError('');
    setPwSuccess('');
    setPwModalOpen(true);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPwError('Semua kolom password wajib diisi.');
      return;
    }
    if (newPassword.length < 6) {
      setPwError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setPwSaving(true);
    try {
      const res = await siperhubApi.changePassword(token, oldPassword, newPassword);
      setPwSuccess(
        res.message || 'Password berhasil diperbarui. Gunakan password baru pada login berikutnya.'
      );
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Gagal memperbarui password.');
    } finally {
      setPwSaving(false);
    }
  };

  const openTicketInspector = (ticket: ServiceTicket) => {
    setDrawerTicket(ticket);
    setSelectedTicketId(ticket.id);
    setDraftBeforeUrl(ticket.infrastructure?.beforePhotoUrl || ticket.complaintPhotoUrl);
    setDraftAfterUrl(ticket.infrastructure?.afterPhotoUrl);
    setBeforeFileName('');
    setAfterFileName('');
    setEparkirNotes(ticket.eparkir?.verificationNotes || '');
    const officerIdx = FIELD_OFFICERS.findIndex(
      (o) => o.name === ticket.infrastructure?.assignedOfficer
    );
    setSelectedOfficerIdx(officerIdx >= 0 ? officerIdx : 0);
    setKirDraft(ticket.kir ? { ...ticket.kir.inspection } : null);
  };

  // Summary counts (derived from real ticket state)
  const counts = useMemo(() => {
    const rusak = tickets.filter((t) => t.pinCategory === 'rusak').length;
    const usulan = tickets.filter((t) => t.pinCategory === 'usulan').length;
    const selesai = tickets.filter((t) => t.pinCategory === 'selesai').length;
    const eparkirPending = tickets.filter(
      (t) => t.category === 'eparkir' && t.eparkir?.verificationStatus !== 'Disetujui'
    ).length;
    const kirQueue = tickets.filter((t) => t.category === 'uji_kir').length;
    return { total: tickets.length, rusak, usulan, selesai, eparkirPending, kirQueue };
  }, [tickets]);

  const mapTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (pinFilter !== 'all' && t.pinCategory !== pinFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q) ||
          (t.kir?.plateNumber.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [tickets, pinFilter, searchQuery]);

  const infraTickets = useMemo(
    () =>
      mapTickets.filter(
        (t) =>
          t.category === 'pju' ||
          t.category === 'perlengkapan_jalan' ||
          t.category === 'pengaduan_umum'
      ),
    [mapTickets]
  );

  const eparkirTickets = useMemo(
    () => mapTickets.filter((t) => t.category === 'eparkir'),
    [mapTickets]
  );

  const kirTickets = useMemo(
    () => mapTickets.filter((t) => t.category === 'uji_kir'),
    [mapTickets]
  );

  const handleFileToDataUrl = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    nameSetter?: (name: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (nameSetter) nameSetter(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateBenchRead = () => {
    if (!kirDraft) return;
    setKirDraft({
      ...kirDraft,
      emisiCoPercent: 0.38,
      emisiHcPpm: 102,
      dayaRemDepanPercent: 78,
      dayaRemBelakangPercent: 71,
      kebisinganDb: 83,
      lampuUtamaCd: 20400,
      sideSlipMm: 1.6,
    });
  };

  const handleExportCsv = () => {
    const header = 'ID Tiket,Kategori,Judul,Alamat,Tahap,Status Peta,Tanggal\n';
    const rows = tickets
      .map(
        (t) =>
          `"${t.id}","${t.category}","${t.title.replace(/"/g, '""')}","${t.address.replace(
            /"/g,
            '""'
          )}","${t.stage}","${t.pinCategory}","${t.createdAt}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'siperhub-kota-bengkulu-tiket.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderStageText = (stage: TicketStage) => {
    if (stage === 'Selesai') {
      return <span className="text-emerald-700 font-semibold">Selesai</span>;
    }
    if (stage === 'Survei/Proses') {
      return <span className="text-amber-700 font-semibold">Survei / Proses</span>;
    }
    return <span className="text-[#0B1F3A] font-semibold">Diterima</span>;
  };

  const renderPinCategoryText = (pin: MapPinCategory) => {
    if (pin === 'rusak') return <span className="text-red-700 font-semibold">Rusak</span>;
    if (pin === 'usulan') return <span className="text-amber-700 font-semibold">Usulan Baru</span>;
    return <span className="text-emerald-700 font-semibold">Selesai</span>;
  };

  return (
    <div className="w-full bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col lg:flex-row min-h-[760px]">
      {/* Left Sidebar Navigation (248px) */}
      <aside className="w-full lg:w-[248px] shrink-0 bg-[#0B1F3A] text-white p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-medium text-amber-300">
              Dinas Perhubungan Kota Bengkulu
            </p>
            <h2 className="font-display text-lg font-bold tracking-tight text-white mt-0.5">
              Pusat Kendali SIPERHUB
            </h2>
          </div>

          <nav aria-label="Menu Dashboard Admin" className="space-y-1">
            {(
              [
                {
                  id: 'peta_operasional',
                  label: 'Peta Kota Bengkulu',
                  Icon: LayoutDashboard,
                  count: `${counts.total}`,
                },
                {
                  id: 'rekayasa_lalin',
                  label: 'Rekayasa Lalu Lintas',
                  Icon: Megaphone,
                  count: `${allTrafficInfos.filter((i) => i.published !== false).length}`,
                },
                {
                  id: 'teknisi_lapangan',
                  label: 'Teknisi & Pengaduan',
                  Icon: Construction,
                  count: `${infraTickets.length}`,
                },
                {
                  id: 'verifikasi_parkir',
                  label: 'Verifikasi E-Parkir',
                  Icon: ParkingSquare,
                  count: `${eparkirTickets.length}`,
                },
                {
                  id: 'uji_kir',
                  label: 'Integrasi Alat Uji KIR',
                  Icon: Gauge,
                  count: `${kirTickets.length}`,
                },
                {
                  id: 'akun_petugas',
                  label: 'Akun Petugas',
                  Icon: Users,
                  count: `${activeOfficerCount}/${maxActiveOfficers}`,
                },
              ] as const
            ).map(({ id, label, Icon, count }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`w-full h-11 px-3 rounded-xl flex items-center justify-between text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#EAB308] text-[#0B1F3A]'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#0B1F3A]' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 mt-5 border-t border-white/15 space-y-4 text-xs">
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <p className="font-semibold text-slate-200">Legenda Pin Peta</p>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                Merah — Rusak
              </span>
              <span className="font-mono tabular-nums">{counts.rusak}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                Kuning — Usulan
              </span>
              <span className="font-mono tabular-nums">{counts.usulan}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Hijau — Selesai
              </span>
              <span className="font-mono tabular-nums">{counts.selesai}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/15 space-y-2">
            <div className="min-w-0">
              <p className="font-semibold text-white truncate">{currentOfficer.fullName}</p>
              <p className="text-[11px] text-slate-300 truncate">
                {currentOfficer.role === 'admin' ? 'Admin' : 'Petugas'} · {currentOfficer.unit}
              </p>
            </div>
            <button
              type="button"
              onClick={openPasswordModal}
              className="w-full h-9 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Ubah Password</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Sesi Petugas</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 bg-slate-50 flex flex-col">
        {/* Top Context Toolbar */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              Operasional Lapangan /{' '}
              <span className="font-medium text-slate-900">
                {section === 'peta_operasional'
                  ? 'Peta Maps Kota Bengkulu & Ringkasan Tiket'
                  : section === 'rekayasa_lalin'
                  ? 'Publikasi Informasi Rekayasa Lalu Lintas'
                  : section === 'teknisi_lapangan'
                  ? 'Penugasan Teknisi PJU, Jalan & Pengaduan'
                  : section === 'verifikasi_parkir'
                  ? 'Verifikasi Berkas E-Parkir'
                  : section === 'uji_kir'
                  ? 'Integrasi Alat Uji Berkala Kendaraan (KIR)'
                  : `Manajemen Akun Petugas (${activeOfficerCount}/${maxActiveOfficers} Aktif)`}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tiket, jalan, atau nopol..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              />
            </div>

            <button
              type="button"
              onClick={openPasswordModal}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Ubah Password</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip (Flat hairline grid, tabular-nums) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border-b border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="px-6 py-4">
            <p className="text-xs text-slate-500">Laporan Rusak / Padam</p>
            <p className="font-display text-2xl font-bold text-red-700 font-mono tabular-nums mt-1">
              {counts.rusak}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pin merah prioritas teknisi</p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-slate-500">Usulan & Antrean Baru</p>
            <p className="font-display text-2xl font-bold text-amber-600 font-mono tabular-nums mt-1">
              {counts.usulan}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pin kuning verifikasi & survei</p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-slate-500">Berkas E-Parkir Tertunda</p>
            <p className="font-display text-2xl font-bold text-[#0B1F3A] font-mono tabular-nums mt-1">
              {counts.eparkirPending}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Menunggu validasi dokumen</p>
          </div>
          <div className="px-6 py-4">
            <p className="text-xs text-slate-500">Tuntas / Selesai</p>
            <p className="font-display text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
              {counts.selesai}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pin hijau terverifikasi</p>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="p-6 space-y-6 flex-1 overflow-y-auto siperhub-scroll">
          {section === 'rekayasa_lalin' && (
            <TrafficManagementPanel
              token={token}
              trafficInfos={allTrafficInfos}
              onTrafficInfosChanged={onTrafficInfosChanged}
            />
          )}

          {section === 'akun_petugas' && (
            <OfficerAccountsPanel
              token={token}
              currentOfficer={currentOfficer}
              officers={officers}
              activeCount={activeOfficerCount}
              maxActive={maxActiveOfficers}
              onOfficersChanged={onOfficersChanged}
            />
          )}

          {/* Interactive Map Section */}
          {section === 'peta_operasional' && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                    Peta Maps Interaktif Kota Bengkulu
                  </h3>
                  <p className="text-xs text-slate-500">
                    Klik pin lokasi untuk melihat detail PJU, perlengkapan jalan, atau menugaskan teknisi
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
                  {(
                    [
                      { id: 'all', label: 'Semua Pin' },
                      { id: 'rusak', label: 'Merah · Rusak' },
                      { id: 'usulan', label: 'Kuning · Usulan Baru' },
                      { id: 'selesai', label: 'Hijau · Selesai' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setPinFilter(btn.id)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        pinFilter === btn.id
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              <BengkuluMap
                mode="monitoring"
                tickets={mapTickets}
                selectedTicketId={selectedTicketId}
                onSelectTicket={(t) => setSelectedTicketId(t?.id || null)}
                onInspectTicket={openTicketInspector}
                heightClass="h-[400px]"
                zoom={13}
              />
            </section>
          )}

          {/* TABEL MANAJEMEN TIKET */}
          {section !== 'rekayasa_lalin' && section !== 'akun_petugas' && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#0B1F3A]" />
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                  {section === 'verifikasi_parkir'
                    ? 'Verifikasi Berkas Pengajuan E-Parkir'
                    : section === 'teknisi_lapangan'
                    ? 'Penugasan Teknisi Lapangan & Dokumentasi Before-After'
                    : section === 'uji_kir'
                    ? 'Antrean & Integrasi Hasil Alat Uji KIR'
                    : 'Tabel Manajemen Tiket Terpadu'}
                </h3>
              </div>

              {section === 'peta_operasional' && (
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setSection('teknisi_lapangan')}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white transition-colors whitespace-nowrap"
                  >
                    Penugasan Teknisi
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('verifikasi_parkir')}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white transition-colors whitespace-nowrap"
                  >
                    Berkas Parkir
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('uji_kir')}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white transition-colors whitespace-nowrap"
                  >
                    Alat Uji KIR
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              {section === 'verifikasi_parkir' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-3 px-4">ID Tiket</th>
                      <th className="py-3 px-4">Zona Parkir & Pemohon</th>
                      <th className="py-3 px-4">Lokasi & Koordinat</th>
                      <th className="py-3 px-4">Surat Permohonan</th>
                      <th className="py-3 px-4">Status Verifikasi</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {eparkirTickets.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-500">
                          Belum ada riwayat pengajuan E-Parkir.
                        </td>
                      </tr>
                    ) : (
                      eparkirTickets.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                            {t.id}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">
                              {t.eparkir?.parkingZoneName || t.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {t.eparkir?.applicantName} · {t.eparkir?.capacityMotor} R2 /{' '}
                              {t.eparkir?.capacityCar} R4
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-800">{t.address}</p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {t.coordinates.lat.toFixed(4)}, {t.coordinates.lng.toFixed(4)}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                            {t.eparkir?.suratPermohonanName}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                            {t.eparkir?.verificationStatus}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openTicketInspector(t)}
                              className="h-9 px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122D52] whitespace-nowrap"
                            >
                              Verifikasi Berkas
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : section === 'uji_kir' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-3 px-4">Antrean</th>
                      <th className="py-3 px-4">Nopol & No. Uji</th>
                      <th className="py-3 px-4">Layanan & Jadwal</th>
                      <th className="py-3 px-4">Emisi / Rem</th>
                      <th className="py-3 px-4">Hasil Alat Uji</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {kirTickets.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-500">
                          Belum ada riwayat antrean Uji KIR.
                        </td>
                      </tr>
                    ) : (
                      kirTickets.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                            {t.kir?.queueCode} · {t.kir?.laneNumber}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-mono font-bold text-slate-900">
                              {t.kir?.plateNumber}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {t.kir?.testNumber} · {t.kir?.vehicleClass}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-800">{t.kir?.serviceType}</p>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {t.kir?.bookingDate} · {t.kir?.timeSlot}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] tabular-nums text-slate-700">
                            CO {t.kir?.inspection.emisiCoPercent}% · Rem{' '}
                            {t.kir?.inspection.dayaRemDepanPercent}%/
                            {t.kir?.inspection.dayaRemBelakangPercent}%
                          </td>
                          <td className="py-3 px-4 font-semibold whitespace-nowrap">
                            <span
                              className={
                                t.kir?.inspection.result === 'Lulus Uji'
                                  ? 'text-emerald-700'
                                  : t.kir?.inspection.result === 'Tidak Lulus (Perbaikan)'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }
                            >
                              {t.kir?.inspection.result}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openTicketInspector(t)}
                              className="h-9 px-3 rounded-lg bg-[#EAB308] text-[#0B1F3A] text-xs font-bold hover:bg-amber-400 whitespace-nowrap"
                            >
                              Input Hasil Uji
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                      <th className="py-3 px-4">ID Tiket</th>
                      <th className="py-3 px-4">Layanan & Judul Laporan</th>
                      <th className="py-3 px-4">Lokasi Bengkulu</th>
                      <th className="py-3 px-4">Teknisi / Unit</th>
                      <th className="py-3 px-4">Status Peta & Tahap</th>
                      <th className="py-3 px-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {(section === 'teknisi_lapangan' ? infraTickets : mapTickets).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-500">
                          Belum ada riwayat laporan atau pengajuan masuk.
                        </td>
                      </tr>
                    ) : (
                      (section === 'teknisi_lapangan' ? infraTickets : mapTickets).map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                            {t.id}
                          </td>
                          <td className="py-3 px-4 max-w-[260px]">
                            <p className="font-semibold text-slate-900 truncate">{t.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {t.category === 'pju'
                                ? 'PJU'
                                : t.category === 'perlengkapan_jalan'
                                ? 'Perlengkapan Jalan'
                                : t.category === 'pengaduan_umum'
                                ? 'Pengaduan Publik'
                                : t.category === 'eparkir'
                                ? 'E-Parkir'
                                : 'Uji KIR'}{' '}
                              · {t.createdAt}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-800">{t.address}</p>
                            <p className="text-[11px] text-slate-500">{t.district}</p>
                          </td>
                          <td className="py-3 px-4">
                            {t.infrastructure?.assignedOfficer ? (
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {t.infrastructure.assignedOfficer}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {t.infrastructure.officerUnit}
                                </p>
                              </div>
                            ) : t.eparkir ? (
                              <span className="text-slate-600">{t.eparkir.verificationStatus}</span>
                            ) : t.kir ? (
                              <span className="font-mono text-slate-700">{t.kir.queueCode}</span>
                            ) : (
                              <span className="text-slate-400">Belum ditugaskan</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {renderPinCategoryText(t.pinCategory)}
                              <span className="text-slate-300">/</span>
                              {renderStageText(t.stage)}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openTicketInspector(t)}
                              className="h-9 px-3 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122D52] whitespace-nowrap"
                            >
                              Kelola Tiket
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>
          )}
        </div>
      </div>

      {/* Operational Detail & Action Modal Drawer */}
      {drawerTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex justify-end">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto siperhub-scroll border-l border-slate-200 flex flex-col">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {drawerTicket.id} · {drawerTicket.createdAt}
                </p>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                  {drawerTicket.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTicket(null)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
                aria-label="Tutup panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 text-sm">
              {/* Location Info */}
              <div className="pb-4 border-b border-slate-100 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <MapPin className="w-4 h-4 text-[#0B1F3A]" />
                  <span>
                    {drawerTicket.address}, {drawerTicket.district}
                  </span>
                </div>
                <p className="font-mono text-xs text-slate-500 tabular-nums pl-6">
                  Koordinat: {drawerTicket.coordinates.lat.toFixed(6)},{' '}
                  {drawerTicket.coordinates.lng.toFixed(6)}
                </p>
                <p className="text-xs text-slate-600 pl-6 pt-1 leading-relaxed">
                  {drawerTicket.description}
                </p>
              </div>

              {/* A. INFRASTRUCTURE & PUBLIC COMPLAINTS: Penugasan Teknisi & Foto Before-After */}
              {(drawerTicket.category === 'pju' ||
                drawerTicket.category === 'perlengkapan_jalan' ||
                drawerTicket.category === 'pengaduan_umum') && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                      <UserCheck className="w-4 h-4" />
                      <span>Penugasan Teknisi Lapangan</span>
                    </h4>
                    <div className="flex gap-2">
                      <select
                        value={selectedOfficerIdx}
                        onChange={(e) => setSelectedOfficerIdx(Number(e.target.value))}
                        className="flex-1 h-11 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900"
                      >
                        {FIELD_OFFICERS.map((off, idx) => (
                          <option key={off.name} value={idx}>
                            {off.name} ({off.unit})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const officer = FIELD_OFFICERS[selectedOfficerIdx];
                          onAssignOfficer(drawerTicket.id, officer.name, officer.unit);
                          setDrawerTicket((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  stage: prev.stage === 'Diterima' ? 'Survei/Proses' : prev.stage,
                                  infrastructure: {
                                    ...prev.infrastructure!,
                                    assignedOfficer: officer.name,
                                    officerUnit: officer.unit,
                                  },
                                }
                              : null
                          );
                        }}
                        className="h-11 px-4 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#122D52] whitespace-nowrap"
                      >
                        Tugaskan
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <h4 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      <span>Dokumentasi Foto Before-After Lapangan</span>
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 hover:border-[#0B1F3A] flex flex-col justify-between gap-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">Foto Before</span>
                          <Upload className="w-4 h-4 text-[#0B1F3A]" />
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          {draftBeforeUrl ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-emerald-700 font-medium truncate">
                                {beforeFileName || 'File terpilih'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-4 h-4 text-slate-400 shrink-0" />
                              <span className="text-slate-500">Unggah Foto</span>
                            </>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileToDataUrl(e, setDraftBeforeUrl, setBeforeFileName)}
                          className="hidden"
                        />
                      </label>

                      <label className="cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 hover:border-[#0B1F3A] flex flex-col justify-between gap-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">Foto After</span>
                          <Upload className="w-4 h-4 text-[#0B1F3A]" />
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          {draftAfterUrl ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-emerald-700 font-medium truncate">
                                {afterFileName || 'File terpilih'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-4 h-4 text-slate-400 shrink-0" />
                              <span className="text-slate-500">Unggah Foto</span>
                            </>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileToDataUrl(e, setDraftAfterUrl, setAfterFileName)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBeforeAfter(
                            drawerTicket.id,
                            draftBeforeUrl,
                            draftAfterUrl,
                            true
                          );
                          setDrawerTicket(null);
                        }}
                        className="flex-1 h-11 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Simpan Before-After & Tandai Selesai</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* B. E-PARKIR: Verifikasi Berkas */}
              {drawerTicket.category === 'eparkir' && drawerTicket.eparkir && (
                <div className="space-y-4">
                  <h4 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Pemeriksaan Berkas E-Parkir</span>
                  </h4>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Lampiran Foto Lokasi</span>
                    {drawerTicket.eparkir.photoUrl ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>File terpilih</span>
                      </span>
                    ) : (
                      <span className="text-slate-500">Belum ada foto dilampirkan</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <p className="text-slate-500">Pemohon</p>
                      <p className="font-semibold text-slate-900">
                        {drawerTicket.eparkir.applicantName}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Telepon</p>
                      <p className="font-mono font-semibold text-slate-900">
                        {drawerTicket.eparkir.applicantPhone}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Surat Permohonan</p>
                      <p className="font-mono text-[#0B1F3A] truncate">
                        {drawerTicket.eparkir.suratPermohonanName}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Kapasitas Usulan</p>
                      <p className="font-mono font-semibold text-slate-900">
                        {drawerTicket.eparkir.capacityMotor} Motor · {drawerTicket.eparkir.capacityCar}{' '}
                        Mobil
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Catatan Verifikator Dishub
                    </label>
                    <textarea
                      rows={2}
                      value={eparkirNotes}
                      onChange={(e) => setEparkirNotes(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onVerifyEparkir(drawerTicket.id, 'Perlu Revisi', eparkirNotes);
                        setDrawerTicket(null);
                      }}
                      className="h-11 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100"
                    >
                      Minta Revisi Berkas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onVerifyEparkir(drawerTicket.id, 'Disetujui', eparkirNotes);
                        setDrawerTicket(null);
                      }}
                      className="h-11 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Setujui & Terbitkan Izin
                    </button>
                  </div>
                </div>
              )}

              {/* C. UJI KIR: Integrasi Alat Uji */}
              {drawerTicket.category === 'uji_kir' && drawerTicket.kir && kirDraft && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      <span>Integrasi Hasil Alat Uji KIR (UPTD PKB)</span>
                    </h4>
                    <button
                      type="button"
                      onClick={handleSimulateBenchRead}
                      className="h-8 px-3 rounded-lg bg-[#F2F6FB] text-[#0B1F3A] text-xs font-semibold hover:bg-slate-200"
                    >
                      Tarik Data Alat Uji
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div>
                      <p className="text-slate-500">Nomor Polisi / Uji</p>
                      <p className="font-mono font-bold text-slate-900">
                        {drawerTicket.kir.plateNumber} · {drawerTicket.kir.testNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Jadwal / Lajur</p>
                      <p className="font-mono font-semibold text-slate-900">
                        {drawerTicket.kir.queueCode} · {drawerTicket.kir.laneNumber}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Emisi CO (%) — Maks 1.5%
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={kirDraft.emisiCoPercent}
                        onChange={(e) =>
                          setKirDraft({ ...kirDraft, emisiCoPercent: Number(e.target.value) })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Emisi HC (ppm) — Maks 200
                      </label>
                      <input
                        type="number"
                        value={kirDraft.emisiHcPpm}
                        onChange={(e) =>
                          setKirDraft({ ...kirDraft, emisiHcPpm: Number(e.target.value) })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Daya Rem Depan (%) — Min 60%
                      </label>
                      <input
                        type="number"
                        value={kirDraft.dayaRemDepanPercent}
                        onChange={(e) =>
                          setKirDraft({
                            ...kirDraft,
                            dayaRemDepanPercent: Number(e.target.value),
                          })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Daya Rem Belakang (%) — Min 60%
                      </label>
                      <input
                        type="number"
                        value={kirDraft.dayaRemBelakangPercent}
                        onChange={(e) =>
                          setKirDraft({
                            ...kirDraft,
                            dayaRemBelakangPercent: Number(e.target.value),
                          })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Lampu Utama (cd) — Min 12.000
                      </label>
                      <input
                        type="number"
                        value={kirDraft.lampuUtamaCd}
                        onChange={(e) =>
                          setKirDraft({ ...kirDraft, lampuUtamaCd: Number(e.target.value) })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Side Slip (mm/m) — Maks ±5
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={kirDraft.sideSlipMm}
                        onChange={(e) =>
                          setKirDraft({ ...kirDraft, sideSlipMm: Number(e.target.value) })
                        }
                        className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveKirInspection(drawerTicket.id, {
                          ...kirDraft,
                          result: 'Tidak Lulus (Perbaikan)',
                        });
                        setDrawerTicket(null);
                      }}
                      className="h-11 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs font-bold hover:bg-red-100"
                    >
                      Tidak Lulus (Perbaikan)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveKirInspection(drawerTicket.id, {
                          ...kirDraft,
                          result: 'Lulus Uji',
                          validUntil: '05 Jun 2027',
                        });
                        setDrawerTicket(null);
                      }}
                      className="h-11 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                    >
                      Tetapkan Lulus Uji KIR
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Ubah Password Modal */}
      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ubah-password-title"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-4 h-4 text-[#EAB308]" />
                <div>
                  <h3 id="ubah-password-title" className="font-display text-sm font-bold">
                    Ubah Password Akun
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {currentOfficer.fullName} (@{currentOfficer.username})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Tutup modal ubah password"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="p-5 space-y-4">
              {pwError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pwError}</span>
                </div>
              )}

              {pwSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{pwSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Password Lama
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Masukkan password saat ini"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <div className="pt-1 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {pwSuccess ? 'Tutup' : 'Batal'}
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="h-10 px-5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#122D52] disabled:opacity-60"
                >
                  {pwSaving ? 'Menyimpan...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
