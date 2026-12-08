import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  MapPin,
  Upload,
  X,
} from 'lucide-react';
import {
  KirServiceType,
  KirTimeSlotQuota,
  LatLng,
  PerlengkapanJenis,
  PerlengkapanMode,
  PjuReportMode,
  ServiceTicket,
} from '../../types/siperhub';
import { BENGKULU_CENTER } from '../../data/bengkuluData';
import { BengkuluMap } from '../BengkuluMap';
import { QrCodeSvg } from '../QrCodeSvg';

interface FlowProps {
  citizenName: string;
  onBack: () => void;
  onSubmitTicket: (ticket: ServiceTicket) => void;
}

const BENGKULU_PRESET_LOCATIONS = [
  { label: 'Jl. Suprapto', district: 'Kec. Ratu Samban', coords: { lat: -3.7889, lng: 102.2548 } },
  { label: 'Jl. S. Parman', district: 'Kec. Ratu Agung', coords: { lat: -3.8012, lng: 102.2712 } },
  { label: 'Jl. Sudirman', district: 'Kec. Teluk Segara', coords: { lat: -3.7906, lng: 102.2571 } },
  { label: 'Pantai Panjang', district: 'Kec. Ratu Samban', coords: { lat: -3.8095, lng: 102.2584 } },
];

/* -------------------------------------------------------------------------- */
/* 1. E-PARKIR FLOW                                                           */
/* -------------------------------------------------------------------------- */
export const EParkirFlow: React.FC<FlowProps> = ({ citizenName, onBack, onSubmitTicket }) => {
  const [zoneName, setZoneName] = useState('');
  const [address, setAddress] = useState('Jl. Jenderal Sudirman No. 52');
  const [district, setDistrict] = useState('Kec. Teluk Segara');
  const [capacityMotor, setCapacityMotor] = useState(20);
  const [capacityCar, setCapacityCar] = useState(5);
  const [coords, setCoords] = useState<LatLng>({ lat: -3.7906, lng: 102.2571 });
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoFileName, setPhotoFileName] = useState('');
  const [suratName, setSuratName] = useState('');
  const [suratSize, setSuratSize] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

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

  const handleSuratUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSuratName(file.name);
    setSuratSize(`${(file.size / (1024 * 1024)).toFixed(2)} MB`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `SPH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowLabel = 'Hari ini · Baru saja';
    const docLabel = suratName || 'Belum dilampirkan';

    const ticket: ServiceTicket = {
      id: newId,
      category: 'eparkir',
      title: `Pengajuan Titik Parkir — ${zoneName || address}`,
      description: `Permohonan titik parkir baru kapasitas ${capacityMotor} motor dan ${capacityCar} mobil di ${address}.`,
      address,
      district,
      coordinates: coords,
      stage: 'Diterima',
      pinCategory: 'usulan',
      createdAt: nowLabel,
      updatedAt: nowLabel,
      reporterName: citizenName,
      timeline: [
        {
          stage: 'Diterima',
          timestamp: nowLabel,
          note: `Berkas ${docLabel} dan pin lokasi berhasil masuk antrean verifikasi E-Parkir.`,
        },
      ],
      eparkir: {
        applicantName: citizenName,
        applicantPhone: '-',
        parkingZoneName: zoneName || `Zona ${address}`,
        capacityMotor,
        capacityCar,
        photoUrl,
        suratPermohonanName: docLabel,
        suratPermohonanSize: suratSize || '-',
        verificationStatus: 'Menunggu Verifikasi',
        verificationNotes: 'Pengajuan baru dari aplikasi masyarakat.',
      },
    };

    onSubmitTicket(ticket);
    setSubmittedId(newId);
  };

  if (submittedId) {
    return (
      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-display text-base font-bold text-slate-900">
            Pengajuan E-Parkir Terkirim
          </h3>
          <p className="text-xs text-slate-600">
            Permohonan titik parkir baru telah diteruskan ke verifikator Dinas Perhubungan.
          </p>
          <p className="font-mono text-sm font-semibold text-[#0B1F3A] pt-1">{submittedId}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#122D52] transition-colors"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 -ml-2 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Pengajuan Titik E-Parkir Baru
          </h2>
          <p className="text-xs text-slate-500">Pin lokasi, foto lapangan & surat permohonan</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-800">
            1. Pin Lokasi Titik Parkir (Peta Interaktif)
          </label>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {BENGKULU_PRESET_LOCATIONS.map((loc) => (
            <button
              key={loc.label}
              type="button"
              onClick={() => {
                setCoords(loc.coords);
                setAddress(loc.label);
                setDistrict(loc.district);
              }}
              className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#0B1F3A]"
            >
              {loc.label}
            </button>
          ))}
        </div>
        <BengkuluMap
          mode="picker"
          pickedLocation={coords}
          onPickLocation={setCoords}
          heightClass="h-48"
          zoom={14}
        />
      </div>

      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Nama Lokasi / Zona Usaha
          </label>
          <input
            type="text"
            required
            placeholder="Contoh: Depan Ruko Sentral Sudirman"
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Kapasitas Motor
            </label>
            <input
              type="number"
              min={1}
              value={capacityMotor}
              onChange={(e) => setCapacityMotor(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Kapasitas Mobil
            </label>
            <input
              type="number"
              min={0}
              value={capacityCar}
              onChange={(e) => setCapacityCar(Number(e.target.value))}
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">
          2. Upload Foto Lokasi Lahan Parkir
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 cursor-pointer hover:border-[#0B1F3A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[#0B1F3A]">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {photoFileName || 'Unggah Foto Lokasi'}
              </p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                {photoFileName ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 font-medium">File terpilih</span>
                  </>
                ) : (
                  <span>Format JPG / PNG</span>
                )}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-[11px] font-semibold text-white inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>{photoFileName ? 'Ganti' : 'Unggah Foto'}</span>
          </span>
          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
        </label>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">
          3. Upload Surat Permohonan (.PDF / .JPG)
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 cursor-pointer hover:border-[#0B1F3A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#0B1F3A] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {suratName || 'Belum ada berkas dipilih'}
              </p>
              <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                {suratName ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700">{suratSize} · File terpilih</span>
                  </>
                ) : (
                  <span>Format PDF atau JPG</span>
                )}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A]">
            Pilih File
          </span>
          <input type="file" accept=".pdf,image/*" onChange={handleSuratUpload} className="hidden" />
        </label>
      </div>

      <button
        type="submit"
        className="w-full h-12 rounded-xl bg-[#EAB308] text-[#0B1F3A] text-sm font-bold hover:bg-amber-400 active:scale-[0.99] transition-all"
      >
        Kirim Pengajuan E-Parkir
      </button>
    </form>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. PERLENGKAPAN JALAN FLOW                                                 */
/* -------------------------------------------------------------------------- */
export const PerlengkapanJalanFlow: React.FC<FlowProps> = ({
  citizenName,
  onBack,
  onSubmitTicket,
}) => {
  const [mode, setMode] = useState<PerlengkapanMode>('Lapor Kerusakan');
  const [equipmentType, setEquipmentType] = useState<PerlengkapanJenis>('Rambu Lalu Lintas');
  const [address, setAddress] = useState('Jl. Mahoni, Simpang Padang Jati');
  const [district, setDistrict] = useState('Kec. Ratu Samban');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<LatLng>({ lat: -3.7985, lng: 102.2673 });
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoFileName, setPhotoFileName] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const equipmentList: PerlengkapanJenis[] = [
    'Rambu Lalu Lintas',
    'Marka Jalan',
    'Cermin Tikungan',
    'Guardrail',
    'APILL (Lampu Lalin)',
  ];

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `SPH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowLabel = 'Hari ini · Baru saja';
    const isDamage = mode === 'Lapor Kerusakan';

    const ticket: ServiceTicket = {
      id: newId,
      category: 'perlengkapan_jalan',
      title: `${isDamage ? 'Kerusakan' : 'Usulan'} ${equipmentType}`,
      description:
        description ||
        `${mode} ${equipmentType} pada ruas ${address} dengan pin titik lokasi pada peta.`,
      address,
      district,
      coordinates: coords,
      stage: 'Diterima',
      pinCategory: isDamage ? 'rusak' : 'usulan',
      createdAt: nowLabel,
      updatedAt: nowLabel,
      reporterName: citizenName,
      complaintPhotoUrl: photoUrl,
      timeline: [
        {
          stage: 'Diterima',
          timestamp: nowLabel,
          note: `Laporan ${mode} (${equipmentType}) beserta titik lokasi peta diterima.`,
        },
      ],
      infrastructure: {
        subType: mode,
        equipmentType,
        geotagPhotoUrl: photoUrl,
        beforePhotoUrl: isDamage ? photoUrl : undefined,
      },
    };

    onSubmitTicket(ticket);
    setSubmittedId(newId);
  };

  if (submittedId) {
    return (
      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-display text-base font-bold text-slate-900">
            Laporan Perlengkapan Jalan Terkirim
          </h3>
          <p className="text-xs text-slate-600">
            Titik koordinat lokasi pada peta dan foto telah tercatat pada pemantauan Dishub Kota Bengkulu.
          </p>
          <p className="font-mono text-sm font-semibold text-[#0B1F3A] pt-1">{submittedId}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 -ml-2 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Perlengkapan Jalan
          </h2>
          <p className="text-xs text-slate-500">Usulan baru atau lapor kerusakan dengan pin peta</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
        {(['Lapor Kerusakan', 'Usulan Pemasangan Baru'] as PerlengkapanMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
              mode === m
                ? 'bg-[#0B1F3A] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-800">
          Jenis Perlengkapan Jalan
        </label>
        <div className="grid grid-cols-2 gap-2">
          {equipmentList.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setEquipmentType(item)}
              className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                equipmentType === item
                  ? 'border-[#0B1F3A] bg-[#F2F6FB] text-[#0B1F3A]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">
          Pin Titik Lokasi Perlengkapan Jalan (Peta Interaktif)
        </label>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {BENGKULU_PRESET_LOCATIONS.map((loc) => (
            <button
              key={loc.label}
              type="button"
              onClick={() => {
                setCoords(loc.coords);
                setAddress(loc.label);
                setDistrict(loc.district);
              }}
              className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#0B1F3A]"
            >
              {loc.label}
            </button>
          ))}
        </div>
        <BengkuluMap
          mode="picker"
          pickedLocation={coords}
          onPickLocation={setCoords}
          heightClass="h-44"
          zoom={14}
        />
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[#0B1F3A] inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>Alamat Titik pada Peta</span>
            </span>
            <span className="font-mono text-slate-600 tabular-nums">
              {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
            </span>
          </div>
          <p className="text-xs font-medium text-slate-800 truncate">
            {address || 'Belum diisi'} · {district}
          </p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">
          Lokasi Ruas Jalan
        </label>
        <input
          type="text"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Contoh: Jl. Mahoni, Simpang Padang Jati"
          className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
        />
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">
          Upload Foto Kondisi Lapangan
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 cursor-pointer hover:border-[#0B1F3A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FEFCE8] text-[#A16207] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {photoFileName || 'Unggah Foto Kondisi'}
              </p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                {photoFileName ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 font-medium">File terpilih</span>
                  </>
                ) : (
                  <span>Format JPG / PNG</span>
                )}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#EAB308] px-3 py-1.5 text-[11px] font-bold text-[#0B1F3A] inline-flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" />
            <span>{photoFileName ? 'Ganti' : 'Unggah'}</span>
          </span>
          <input type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
        </label>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">
          Keterangan Kondisi / Kebutuhan
        </label>
        <textarea
          rows={2}
          placeholder="Jelaskan kondisi rambu/marka atau kebutuhan pemasangan..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
        />
      </div>

      <button
        type="submit"
        className="w-full h-12 rounded-xl bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#122D52] transition-colors"
      >
        Kirim {mode}
      </button>
    </form>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. LAPOR & PASANG PJU FLOW                                                 */
/* -------------------------------------------------------------------------- */
export const PjuFlow: React.FC<FlowProps> = ({ citizenName, onBack, onSubmitTicket }) => {
  const [mode, setMode] = useState<PjuReportMode>('Lapor Lampu Mati');
  const [outageAddress, setOutageAddress] = useState('Jl. S. Parman No. 88, Tanah Patah');
  const [outageDistrict, setOutageDistrict] = useState('Kec. Ratu Agung');
  const [outageCoords, setOutageCoords] = useState<LatLng>({ lat: -3.8012, lng: 102.2712 });
  const [outagePhotoUrl, setOutagePhotoUrl] = useState<string | undefined>(undefined);
  const [outagePhotoName, setOutagePhotoName] = useState('');
  const [newPoleAddress, setNewPoleAddress] = useState('Jl. Kalimantan, Rawa Makmur');
  const [newPoleCoords, setNewPoleCoords] = useState<LatLng>(BENGKULU_CENTER);
  const [issueNote, setIssueNote] = useState('Lampu padam total sejak malam hari');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleOutagePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOutagePhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setOutagePhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `SPH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowLabel = 'Hari ini · Baru saja';
    const isOutage = mode === 'Lapor Lampu Mati';

    const ticket: ServiceTicket = {
      id: newId,
      category: 'pju',
      title: isOutage
        ? `Lampu PJU Padam — ${outageAddress}`
        : `Permohonan Tiang PJU Baru — ${newPoleAddress}`,
      description: issueNote,
      address: isOutage ? outageAddress : newPoleAddress,
      district: isOutage ? outageDistrict : 'Kec. Muara Bangka Hulu',
      coordinates: isOutage ? outageCoords : newPoleCoords,
      stage: 'Diterima',
      pinCategory: isOutage ? 'rusak' : 'usulan',
      createdAt: nowLabel,
      updatedAt: nowLabel,
      reporterName: citizenName,
      complaintPhotoUrl: isOutage ? outagePhotoUrl : undefined,
      timeline: [
        {
          stage: 'Diterima',
          timestamp: nowLabel,
          note: isOutage
            ? `Tiket gangguan lampu PJU di ${outageAddress} masuk ke tim teknis PJU.`
            : 'Permohonan titik PJU baru dijadwalkan untuk survei jaringan.',
        },
      ],
      infrastructure: {
        subType: mode,
        wattage: isOutage ? '120W LED' : '90W LED Smart',
        geotagPhotoUrl: isOutage ? outagePhotoUrl : undefined,
        beforePhotoUrl: isOutage ? outagePhotoUrl : undefined,
      },
    };

    onSubmitTicket(ticket);
    setSubmittedId(newId);
  };

  if (submittedId) {
    return (
      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="font-display text-base font-bold text-slate-900">
            Laporan PJU Berhasil Dibuat
          </h3>
          <p className="text-xs text-slate-600">
            Tim teknisi PJU Dinas Perhubungan akan menindaklanjuti sesuai prioritas koridor.
          </p>
          <p className="font-mono text-sm font-semibold text-[#0B1F3A] pt-1">{submittedId}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 -ml-2 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Lapor & Pasang PJU
          </h2>
          <p className="text-xs text-slate-500">
            Tentukan titik lokasi lampu mati pada peta atau ajukan tiang baru
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
        {(['Lapor Lampu Mati', 'Permohonan Tiang Baru'] as PjuReportMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
              mode === m
                ? 'bg-[#0B1F3A] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === 'Lapor Lampu Mati' ? (
        <div className="space-y-3">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-800">
              Pin Lokasi Lampu PJU Rusak (Peta Interaktif)
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {BENGKULU_PRESET_LOCATIONS.map((loc) => (
                <button
                  key={loc.label}
                  type="button"
                  onClick={() => {
                    setOutageCoords(loc.coords);
                    setOutageAddress(loc.label);
                    setOutageDistrict(loc.district);
                  }}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#0B1F3A]"
                >
                  {loc.label}
                </button>
              ))}
            </div>
            <BengkuluMap
              mode="picker"
              pickedLocation={outageCoords}
              onPickLocation={setOutageCoords}
              heightClass="h-48"
              zoom={14}
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#0B1F3A] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Alamat & Titik Lokasi Dipilih</span>
                </span>
                <span className="font-mono text-slate-600 tabular-nums">
                  {outageCoords.lat.toFixed(6)}, {outageCoords.lng.toFixed(6)}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-800 truncate">
                {outageAddress || 'Belum diisi'} · {outageDistrict}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Alamat / Ruas Jalan Lampu Rusak
            </label>
            <input
              type="text"
              required
              value={outageAddress}
              onChange={(e) => setOutageAddress(e.target.value)}
              placeholder="Contoh: Jl. S. Parman No. 88, Tanah Patah"
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-800">
              Upload Foto Kondisi Lampu Rusak
            </label>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 cursor-pointer hover:border-[#0B1F3A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[#0B1F3A]">
                  <Camera className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {outagePhotoName || 'Unggah Foto Lampu Rusak'}
                  </p>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    {outagePhotoName ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="text-emerald-700 font-medium">File terpilih</span>
                      </>
                    ) : (
                      <span>Format JPG / PNG</span>
                    )}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-[11px] font-semibold text-white inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{outagePhotoName ? 'Ganti' : 'Unggah Foto'}</span>
              </span>
              <input type="file" accept="image/*" onChange={handleOutagePhoto} className="hidden" />
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Alamat / Ruas Jalan Usulan
            </label>
            <input
              type="text"
              required
              value={newPoleAddress}
              onChange={(e) => setNewPoleAddress(e.target.value)}
              className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
          <BengkuluMap
            mode="picker"
            pickedLocation={newPoleCoords}
            onPickLocation={setNewPoleCoords}
            heightClass="h-44"
            zoom={14}
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">
          Catatan / Keterangan Tambahan
        </label>
        <textarea
          rows={2}
          value={issueNote}
          onChange={(e) => setIssueNote(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
        />
      </div>

      <button
        type="submit"
        className="w-full h-12 rounded-xl bg-[#EAB308] text-[#0B1F3A] text-sm font-bold hover:bg-amber-400 transition-colors"
      >
        {mode === 'Lapor Lampu Mati' ? 'Kirim Laporan Lampu Mati' : 'Ajukan Tiang PJU Baru'}
      </button>
    </form>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. BOOKING UJI KIR FLOW                                                    */
/* -------------------------------------------------------------------------- */
interface UjiKirFlowProps extends FlowProps {
  kirSlots: KirTimeSlotQuota[];
  defaultPlate?: string;
  defaultTestNo?: string;
}

export const UjiKirFlow: React.FC<UjiKirFlowProps> = ({
  citizenName,
  onBack,
  onSubmitTicket,
  kirSlots,
  defaultPlate = '',
  defaultTestNo = '',
}) => {
  const [plateNumber, setPlateNumber] = useState(defaultPlate);
  const [testNumber, setTestNumber] = useState(defaultTestNo);
  const [vehicleClass, setVehicleClass] = useState('Mobil Barang (Pick Up < 3.500 kg)');
  const [serviceType, setServiceType] = useState<KirServiceType>('Uji Berkala 6 Bulan');
  const [bookingDate, setBookingDate] = useState('2026-12-06');
  const [selectedSlot, setSelectedSlot] = useState(kirSlots[1]?.slot || '09:00 - 10:00 WIB');
  const [vehiclePhotoUrl, setVehiclePhotoUrl] = useState<string | undefined>(undefined);
  const [vehiclePhotoName, setVehiclePhotoName] = useState('');
  const [createdTicket, setCreatedTicket] = useState<ServiceTicket | null>(null);

  const serviceTypes: KirServiceType[] = [
    'Uji Berkala 6 Bulan',
    'Uji Pertama',
    'Numpang Uji Masuk',
    'Mutasi Uji',
  ];

  const handleVehiclePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVehiclePhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVehiclePhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `SPH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const queueCode = `KIR-${String.fromCharCode(65 + Math.floor(Math.random() * 3))}${Math.floor(
      10 + Math.random() * 89
    )}`;
    const singleLane = 'Lajur Uji 1';
    const nowLabel = 'Hari ini · Baru saja';

    const ticket: ServiceTicket = {
      id: newId,
      category: 'uji_kir',
      title: `Booking Uji KIR — ${plateNumber.toUpperCase()}`,
      description: `${serviceType} (${vehicleClass}) di UPTD PKB Pagar Dewa.`,
      address: 'UPTD PKB Dinas Perhubungan, Jl. Adam Malik',
      district: 'Kec. Selebar',
      coordinates: { lat: -3.8351, lng: 102.3094 },
      stage: 'Diterima',
      pinCategory: 'usulan',
      createdAt: nowLabel,
      updatedAt: nowLabel,
      reporterName: citizenName,
      complaintPhotoUrl: vehiclePhotoUrl,
      timeline: [
        {
          stage: 'Diterima',
          timestamp: nowLabel,
          note: `E-Ticket ${queueCode} (${singleLane}) pukul ${selectedSlot} terbit.`,
        },
      ],
      kir: {
        plateNumber: plateNumber.toUpperCase(),
        testNumber: testNumber.toUpperCase(),
        vehicleClass,
        serviceType,
        bookingDate,
        timeSlot: selectedSlot,
        laneNumber: singleLane,
        queueCode,
        vehiclePhotoUrl,
        inspection: {
          emisiCoPercent: 0,
          emisiHcPpm: 0,
          dayaRemDepanPercent: 0,
          dayaRemBelakangPercent: 0,
          kebisinganDb: 0,
          lampuUtamaCd: 0,
          sideSlipMm: 0,
          inspectorName: 'Budi Santoso, S.Si.T.',
          result: 'Menunggu Uji',
        },
      },
    };

    onSubmitTicket(ticket);
    setCreatedTicket(ticket);
  };

  if (createdTicket && createdTicket.kir) {
    return (
      <div className="p-4 space-y-4 pb-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            E-Ticket Antrean Uji KIR
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="bg-[#0B1F3A] px-4 py-3 text-white flex items-center justify-between">
            <div>
              <p className="text-[11px] text-amber-300 font-semibold">UPTD PKB KOTA BENGKULU</p>
              <p className="font-mono text-lg font-bold tracking-tight">
                {createdTicket.kir.queueCode}
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <p className="text-slate-300">Kode Tiket</p>
              <p className="font-semibold text-white">{createdTicket.id}</p>
            </div>
          </div>

          <div className="p-4 flex flex-col items-center border-b border-dashed border-slate-200">
            <div className="p-2.5 rounded-xl border border-slate-200 bg-white">
              <QrCodeSvg value={`${createdTicket.id}|${createdTicket.kir.queueCode}`} size={140} />
            </div>
            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Pindai QR ini pada portal masuk lajur uji UPTD PKB Pagar Dewa
            </p>
          </div>

          <div className="p-4 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
            <div>
              <p className="text-slate-500">Nomor Polisi</p>
              <p className="font-mono font-bold text-slate-900">{createdTicket.kir.plateNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Nomor Uji</p>
              <p className="font-mono font-bold text-slate-900">{createdTicket.kir.testNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Jenis Layanan</p>
              <p className="font-semibold text-slate-900">{createdTicket.kir.serviceType}</p>
            </div>
            <div>
              <p className="text-slate-500">Lajur Pemeriksaan</p>
              <p className="font-semibold text-slate-900">{createdTicket.kir.laneNumber}</p>
            </div>
            <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-slate-500">Jadwal Kedatangan</span>
              <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                {createdTicket.kir.bookingDate} · {createdTicket.kir.timeSlot}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold"
        >
          Selesai & Kembali ke Beranda
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-6">
      <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
        <button
          type="button"
          onClick={onBack}
          className="w-11 h-11 -ml-2 flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">Booking Uji KIR</h2>
          <p className="text-xs text-slate-500">Reservasi jadwal & E-Ticket QR antrean</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">Nomor Polisi</label>
          <input
            type="text"
            required
            placeholder="Contoh: BD 1482 CZ"
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value)}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">Nomor Uji</label>
          <input
            type="text"
            required
            placeholder="Contoh: BKL-094821"
            value={testNumber}
            onChange={(e) => setTestNumber(e.target.value)}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">Jenis Kendaraan</label>
        <select
          value={vehicleClass}
          onChange={(e) => setVehicleClass(e.target.value)}
          className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
        >
          <option>Mobil Barang (Pick Up &lt; 3.500 kg)</option>
          <option>Truk Ringan (JBB 7.500 kg)</option>
          <option>Angkutan Kota / Penumpang Umum</option>
          <option>Bus Sedang / Pariwisata</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-800">
          Upload Foto Kendaraan
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 cursor-pointer hover:border-[#0B1F3A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[#0B1F3A]">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {vehiclePhotoName || 'Unggah Foto Kendaraan'}
              </p>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                {vehiclePhotoName ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 font-medium">File terpilih</span>
                  </>
                ) : (
                  <span>Format JPG / PNG</span>
                )}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-[11px] font-semibold text-white inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>{vehiclePhotoName ? 'Ganti' : 'Unggah Foto'}</span>
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={handleVehiclePhotoUpload}
            className="hidden"
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-800">Pilihan Jenis Layanan</label>
        <div className="grid grid-cols-2 gap-2">
          {serviceTypes.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setServiceType(st)}
              className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                serviceType === st
                  ? 'border-[#0B1F3A] bg-[#F2F6FB] text-[#0B1F3A]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-1">Tanggal Uji</label>
        <input
          type="date"
          required
          value={bookingDate}
          onChange={(e) => setBookingDate(e.target.value)}
          className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-slate-800">
            Jadwal Kedatangan (Time-Slot)
          </label>
          <span className="font-mono text-[11px] font-semibold text-[#0B1F3A]">
            Lajur Uji 1
          </span>
        </div>
        <div className="space-y-2">
          {kirSlots.map((slotItem) => {
            const active = selectedSlot === slotItem.slot;
            return (
              <button
                key={slotItem.slot}
                type="button"
                disabled={slotItem.remaining <= 0}
                onClick={() => setSelectedSlot(slotItem.slot)}
                className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                  active
                    ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-mono font-semibold tabular-nums">
                  <MapPin className="w-3.5 h-3.5 opacity-75" />
                  <span>{slotItem.slot}</span>
                </div>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-amber-300' : 'text-slate-500'
                  }`}
                >
                  Lajur Uji 1 · Sisa {slotItem.remaining} slot
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        className="w-full h-12 rounded-xl bg-[#EAB308] text-[#0B1F3A] text-sm font-bold hover:bg-amber-400 transition-colors"
      >
        Terbitkan E-Ticket QR Antrean
      </button>
    </form>
  );
};
