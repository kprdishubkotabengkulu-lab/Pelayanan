import {
  AppNotification,
  KirTimeSlotQuota,
  PjuPoleRecord,
  ServiceTicket,
  TrafficInfoBanner,
} from '../types/siperhub';

export const BENGKULU_CENTER = { lat: -3.7928, lng: 102.2608 };

export const FIELD_OFFICERS = [
  { name: 'Rizky Pratama, S.T.', unit: 'Tim Teknis PJU Barat' },
  { name: 'Dedi Kurniawan', unit: 'Tim Teknis PJU Selatan' },
  { name: 'Agus Setiawan, A.Md.LLAJ', unit: 'Tim Perlengkapan Jalan' },
  { name: 'Fajar Ramadhan', unit: 'Tim Rekayasa & APILL' },
  { name: 'Budi Santoso, S.Si.T.', unit: 'Penguji Madya UPTD PKB' },
];

export const PJU_POLE_REGISTRY: PjuPoleRecord[] = [
  {
    poleId: 'PJU-BKL-042',
    address: 'Jl. S. Parman No. 88, Tanah Patah',
    district: 'Ratu Agung',
    wattage: '120W LED Smart',
    coordinates: { lat: -3.8012, lng: 102.2712 },
    condition: 'Padam',
  },
  {
    poleId: 'PJU-BKL-108',
    address: 'Jl. Pariwisata Pantai Panjang KM 2',
    district: 'Ratu Samban',
    wattage: '150W LED Pesisir',
    coordinates: { lat: -3.8095, lng: 102.2584 },
    condition: 'Padam',
  },
  {
    poleId: 'PJU-BKL-215',
    address: 'Jl. Kalimantan, Simpang Rawa Makmur',
    district: 'Muara Bangka Hulu',
    wattage: '90W LED Solar',
    coordinates: { lat: -3.7604, lng: 102.2752 },
    condition: 'Normal',
  },
  {
    poleId: 'PJU-BKL-309',
    address: 'Jl. Adam Malik, Depan RSUD M. Yunus',
    district: 'Selebar',
    wattage: '120W LED Smart',
    coordinates: { lat: -3.8351, lng: 102.3094 },
    condition: 'Normal',
  },
];

export const INITIAL_TRAFFIC_BANNERS: TrafficInfoBanner[] = [
  {
    id: 'bn-01',
    kind: 'rekayasa',
    title: 'Rekayasa Lalu Lintas Jl. Suprapto – Simpang Lima',
    summary:
      'Pengalihan arus satu arah ke Jl. KZ Abidin II pukul 08:00–17:00 WIB selama pemeliharaan marka dan APILL.',
    effectiveWindow: 'Hari ini · 08:00–17:00 WIB',
    corridor: 'Koridor Simpang Lima Ratu Samban',
  },
  {
    id: 'bn-02',
    kind: 'kuota_kir',
    title: 'Kuota Antrean Uji KIR UPTD Pagar Dewa',
    summary:
      'Tersedia 18 dari 60 slot layanan hari ini untuk Uji Berkala, Uji Pertama, dan Mutasi Kendaraan.',
    effectiveWindow: 'Tutup Pendaftaran 15:00 WIB',
    corridor: 'UPTD PKB Jl. Adam Malik',
  },
];

export const INITIAL_KIR_SLOTS: KirTimeSlotQuota[] = [
  { slot: '08:00 - 09:00 WIB', remaining: 2, total: 12, lane: 'Lajur Uji 1' },
  { slot: '09:00 - 10:00 WIB', remaining: 4, total: 12, lane: 'Lajur Uji 1' },
  { slot: '10:00 - 11:00 WIB', remaining: 5, total: 12, lane: 'Lajur Uji 1' },
  { slot: '13:00 - 14:00 WIB', remaining: 4, total: 12, lane: 'Lajur Uji 1' },
  { slot: '14:00 - 15:00 WIB', remaining: 3, total: 12, lane: 'Lajur Uji 1' },
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [];

export const INITIAL_TICKETS: ServiceTicket[] = [];

