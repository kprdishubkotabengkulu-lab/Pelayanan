export type ServiceCategory =
  | 'eparkir'
  | 'perlengkapan_jalan'
  | 'pju'
  | 'uji_kir'
  | 'pengaduan_umum';

export type TicketStage = 'Diterima' | 'Survei/Proses' | 'Selesai';

export type MapPinCategory = 'rusak' | 'usulan' | 'selesai';

export type PerlengkapanJenis =
  | 'Rambu Lalu Lintas'
  | 'Marka Jalan'
  | 'Cermin Tikungan'
  | 'Guardrail'
  | 'APILL (Lampu Lalin)';

export type PerlengkapanMode = 'Usulan Pemasangan Baru' | 'Lapor Kerusakan';

export type PjuReportMode = 'Lapor Lampu Mati' | 'Permohonan Tiang Baru';

export type KirServiceType =
  | 'Uji Berkala 6 Bulan'
  | 'Uji Pertama'
  | 'Numpang Uji Masuk'
  | 'Mutasi Uji';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface TimelineEvent {
  stage: TicketStage;
  timestamp: string;
  note: string;
}

export interface EparkirDetails {
  applicantName: string;
  applicantPhone: string;
  parkingZoneName: string;
  capacityMotor: number;
  capacityCar: number;
  photoUrl?: string;
  suratPermohonanName: string;
  suratPermohonanSize: string;
  verificationStatus: 'Menunggu Verifikasi' | 'Berkas Lengkap' | 'Perlu Revisi' | 'Disetujui';
  verificationNotes?: string;
}

export interface InfrastructureDetails {
  subType: PerlengkapanMode | PjuReportMode;
  equipmentType?: PerlengkapanJenis;
  poleId?: string;
  wattage?: string;
  geotagPhotoUrl?: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  assignedOfficer?: string;
  officerUnit?: string;
}

export interface KirInspectionMetrics {
  emisiCoPercent: number;
  emisiHcPpm: number;
  dayaRemDepanPercent: number;
  dayaRemBelakangPercent: number;
  kebisinganDb: number;
  lampuUtamaCd: number;
  sideSlipMm: number;
  inspectorName: string;
  result: 'Menunggu Uji' | 'Lulus Uji' | 'Tidak Lulus (Perbaikan)';
  validUntil?: string;
}

export interface KirBookingDetails {
  plateNumber: string;
  testNumber: string;
  vehicleClass: string;
  serviceType: KirServiceType;
  bookingDate: string;
  timeSlot: string;
  laneNumber: string;
  queueCode: string;
  vehiclePhotoUrl?: string;
  inspection: KirInspectionMetrics;
}

export interface ServiceTicket {
  id: string;
  category: ServiceCategory;
  title: string;
  description: string;
  address: string;
  district: string;
  coordinates: LatLng;
  stage: TicketStage;
  pinCategory: MapPinCategory;
  createdAt: string;
  updatedAt: string;
  reporterName: string;
  reporterPhone?: string;
  complaintPhotoUrl?: string;
  timeline: TimelineEvent[];
  eparkir?: EparkirDetails;
  infrastructure?: InfrastructureDetails;
  kir?: KirBookingDetails;
}

export type TrafficInfoCategory =
  | 'Penutupan Jalan'
  | 'Pengalihan Arus'
  | 'Buka-Tutup Jalur'
  | 'Info Layanan KIR';

export interface TrafficInfoBanner {
  id: string;
  kind: 'rekayasa' | 'kuota_kir';
  category?: TrafficInfoCategory;
  title: string;
  summary: string;
  effectiveWindow: string;
  corridor: string;
  published?: boolean;
  authorName?: string;
  updatedAt?: string;
}

export interface AppNotification {
  id: string;
  ticketId: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PjuPoleRecord {
  poleId: string;
  address: string;
  district: string;
  wattage: string;
  coordinates: LatLng;
  condition: 'Normal' | 'Padam';
}

export interface KirTimeSlotQuota {
  slot: string;
  remaining: number;
  total: number;
  lane: string;
}

export interface OfficerAccount {
  id: string;
  username: string;
  fullName: string;
  nip: string;
  unit: string;
  role: 'admin' | 'petugas';
  active: boolean;
  createdAt: string;
}

export interface AuthMeta {
  hasClaimedAdmin: boolean;
  envPasscodeConfigured: boolean;
  activeOfficerCount: number;
  maxActiveOfficers: number;
}

export interface GoogleUser {
  name: string;
  email: string;
}

