import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Megaphone,
  Send,
  Upload,
} from 'lucide-react';
import {
  LatLng,
  MapPinCategory,
  ServiceTicket,
  TrafficInfoBanner,
} from '../../types/siperhub';
import { BENGKULU_CENTER } from '../../data/bengkuluData';
import { BengkuluMap } from '../BengkuluMap';

interface PublicComplaintPortalProps {
  citizenName?: string;
  tickets: ServiceTicket[];
  trafficInfos: TrafficInfoBanner[];
  onSubmitComplaint: (payload: {
    title: string;
    description: string;
    address: string;
    district: string;
    reporterName: string;
    reporterPhone?: string;
    coordinates: LatLng;
    pinCategory: 'rusak' | 'usulan';
    complaintPhotoUrl?: string;
  }) => Promise<ServiceTicket>;
  onOpenDashboard: () => void;
}

const COMPLAINT_KINDS = [
  { label: 'Lampu PJU Padam / Kabel Putus', pinCategory: 'rusak' as const },
  { label: 'Kerusakan Rambu / Marka / APILL', pinCategory: 'rusak' as const },
  { label: 'Kemacetan / Parkir Liar Mengganggu', pinCategory: 'rusak' as const },
  { label: 'Usulan Rambu / PJU / Zona Selamat', pinCategory: 'usulan' as const },
];

export const PublicComplaintPortal: React.FC<PublicComplaintPortalProps> = ({
  citizenName,
  tickets,
  trafficInfos,
  onSubmitComplaint,
  onOpenDashboard,
}) => {
  const [mapMode, setMapMode] = useState<'monitoring' | 'picker'>('monitoring');
  const [mapFilter, setMapFilter] = useState<'all' | MapPinCategory>('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets[0]?.id || null
  );

  // Complaint Form state (no login required)
  const [complaintKindIdx, setComplaintKindIdx] = useState(0);
  const [reporterName, setReporterName] = useState(citizenName || '');
  const [reporterPhone, setReporterPhone] = useState('');
  const [address, setAddress] = useState('Jl. Suprapto, Ratu Samban');
  const [district, setDistrict] = useState('Kec. Ratu Samban');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<LatLng>(BENGKULU_CENTER);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoFileName, setPhotoFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<ServiceTicket | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  useEffect(() => {
    if (citizenName) {
      setReporterName((prev) => prev || citizenName);
    }
  }, [citizenName]);

  const visibleMapTickets = useMemo(() => {
    if (mapFilter === 'all') return tickets;
    return tickets.filter((t) => t.pinCategory === mapFilter);
  }, [tickets, mapFilter]);

  const handleUseMyGps = () => {
    setLocatingGps(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          });
          setMapMode('picker');
          setLocatingGps(false);
        },
        () => {
          setCoords({ lat: -3.79421, lng: 102.26245 });
          setMapMode('picker');
          setLocatingGps(false);
        },
        { timeout: 2500 }
      );
    } else {
      setCoords({ lat: -3.79421, lng: 102.26245 });
      setMapMode('picker');
      setLocatingGps(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const chosen = COMPLAINT_KINDS[complaintKindIdx];
      const created = await onSubmitComplaint({
        title: `${chosen.label} — ${address}`,
        description:
          description.trim() ||
          `Pengaduan masyarakat (${chosen.label}) pada koordinat ${coords.lat.toFixed(
            5
          )}, ${coords.lng.toFixed(5)}.`,
        address,
        district,
        reporterName: reporterName.trim() || 'Warga Kota Bengkulu',
        reporterPhone: reporterPhone.trim() || undefined,
        coordinates: coords,
        pinCategory: chosen.pinCategory,
        complaintPhotoUrl: photoUrl,
      });
      setSubmittedTicket(created);
      setSelectedTicketId(created.id);
      setMapMode('monitoring');
      setDescription('');
      setPhotoUrl(undefined);
      setPhotoFileName('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengirim pengaduan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. REAL-TIME TRAFFIC ENGINEERING FEED (Directly controlled by logged-in officers) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FEFCE8] text-[#A16207] flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Informasi Rekayasa Lalu Lintas Terkini
              </h2>
              <p className="text-xs text-slate-500">
                Pembaruan langsung dari petugas lapangan Dinas Perhubungan Kota Bengkulu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 whitespace-nowrap"
          >
            Login Petugas
          </button>
        </div>

        {trafficInfos.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            Belum ada pengumuman rekayasa lalu lintas aktif saat ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {trafficInfos.map((info) => (
              <article
                key={info.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-semibold text-[#0B1F3A]">
                    {info.category ||
                      (info.kind === 'rekayasa' ? 'Rekayasa Lalu Lintas' : 'Info Layanan KIR')}
                  </span>
                  <span className="font-mono tabular-nums">{info.effectiveWindow}</span>
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
                  {info.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{info.summary}</p>
                <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{info.corridor}</span>
                  <span>{info.updatedAt || 'Terpublikasi'}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. PUBLIC COMPLAINT SUBMISSION (NO LOGIN) + INTERACTIVE GOOGLE MAPS PIN LOCATOR */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-amber-600">
              Layanan Publik Tanpa Login
            </p>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              Pengaduan Masyarakat & Peta Titik Koordinat Lokasi
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Tandai titik koordinat langsung pada Google Maps Kota Bengkulu dan kirim laporan tanpa perlu mendaftar akun.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setMapMode('monitoring')}
              className={`h-9 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mapMode === 'monitoring'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lihat Pin Pengaduan ({tickets.length})
            </button>
            <button
              type="button"
              onClick={() => setMapMode('picker')}
              className={`h-9 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mapMode === 'picker'
                  ? 'bg-[#EAB308] text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tandai Titik Lokasi
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Interactive Google Maps Column */}
          <div className="xl:col-span-7 space-y-3">
            {mapMode === 'monitoring' ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'rusak', label: 'Rusak' },
                      { id: 'usulan', label: 'Usulan' },
                      { id: 'selesai', label: 'Selesai' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setMapFilter(f.id)}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                        mapFilter === f.id
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {visibleMapTickets.length} titik pengaduan tampil
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F2F6FB] px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-[#0B1F3A] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  Klik peta di bawah untuk meletakkan pin koordinat aduan
                </span>
                <button
                  type="button"
                  onClick={handleUseMyGps}
                  className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A] hover:underline"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{locatingGps ? 'Mencari GPS...' : 'Gunakan GPS Saya'}</span>
                </button>
              </div>
            )}

            <BengkuluMap
              mode={mapMode}
              tickets={visibleMapTickets}
              selectedTicketId={selectedTicketId}
              onSelectTicket={(t) => setSelectedTicketId(t?.id || null)}
              pickedLocation={coords}
              onPickLocation={(c) => setCoords(c)}
              heightClass="h-[390px]"
              zoom={13}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                  Merah: Rusak / Darurat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  Kuning: Usulan Baru
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                  Hijau: Selesai
                </span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                Pin Pilihan: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            </div>
          </div>

          {/* Public Complaint Form Column */}
          <form onSubmit={handleSubmit} className="xl:col-span-5 space-y-3.5">
            {submittedTicket && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">
                    Pengaduan terkirim! Kode: <span className="font-mono">{submittedTicket.id}</span>
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Pin lokasi Anda sudah ditandai pada Peta Pengaduan Kota Bengkulu.
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-center gap-2 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Jenis Pengaduan / Laporan
              </label>
              <select
                value={complaintKindIdx}
                onChange={(e) => setComplaintKindIdx(Number(e.target.value))}
                className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              >
                {COMPLAINT_KINDS.map((k, idx) => (
                  <option key={k.label} value={idx}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Nama Pelapor
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama Anda"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  No. WhatsApp (Opsional)
                </label>
                <input
                  type="tel"
                  placeholder="08xx-xxxx-xxxx"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Jalan / Patokan Lokasi
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kecamatan
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                >
                  <option>Kec. Ratu Samban</option>
                  <option>Kec. Ratu Agung</option>
                  <option>Kec. Teluk Segara</option>
                  <option>Kec. Gading Cempaka</option>
                  <option>Kec. Selebar</option>
                  <option>Kec. Muara Bangka Hulu</option>
                  <option>Kec. Singaran Pati</option>
                  <option>Kec. Sungai Serut</option>
                  <option>Kec. Kampung Melayu</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Titik Koordinat Pengaduan</p>
                <p className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                  {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapMode('picker')}
                className="shrink-0 h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-[#0B1F3A] hover:border-[#0B1F3A]"
              >
                Geser Pin di Peta
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Detail Kondisi Pengaduan
              </label>
              <textarea
                rows={2}
                required
                placeholder="Ceritakan keluhan atau kondisi di lokasi..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              />
            </div>

            <div>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 cursor-pointer hover:border-[#0B1F3A]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[#0B1F3A]">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {photoFileName || 'Unggah Foto (Opsional)'}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      {photoUrl ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="text-emerald-700 font-medium">File terpilih</span>
                        </>
                      ) : (
                        <span>Lampiran foto bukti lapangan</span>
                      )}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A]">
                  <Upload className="w-3 h-3" />
                  <span>{photoUrl ? 'Ganti' : 'Unggah'}</span>
                </span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#EAB308] text-[#0B1F3A] text-xs font-bold hover:bg-amber-400 disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Mengirim Pengaduan...' : 'Kirim Pengaduan Tanpa Login'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
