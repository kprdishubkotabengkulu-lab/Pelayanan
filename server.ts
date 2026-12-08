import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const MAX_ACTIVE_OFFICERS = 12;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'siperhub-db.json');
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface LatLng {
  lat: number;
  lng: number;
}

interface OfficerRecord {
  id: string;
  username: string;
  fullName: string;
  nip: string;
  unit: string;
  role: 'admin' | 'petugas';
  active: boolean;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface TrafficInfoRecord {
  id: string;
  kind: 'rekayasa' | 'kuota_kir';
  category: 'Penutupan Jalan' | 'Pengalihan Arus' | 'Buka-Tutup Jalur' | 'Info Layanan KIR';
  title: string;
  summary: string;
  effectiveWindow: string;
  corridor: string;
  published: boolean;
  authorName: string;
  updatedAt: string;
}

interface TimelineEvent {
  stage: 'Diterima' | 'Survei/Proses' | 'Selesai';
  timestamp: string;
  note: string;
}

interface TicketRecord {
  id: string;
  category: 'eparkir' | 'perlengkapan_jalan' | 'pju' | 'uji_kir' | 'pengaduan_umum';
  title: string;
  description: string;
  address: string;
  district: string;
  coordinates: LatLng;
  stage: 'Diterima' | 'Survei/Proses' | 'Selesai';
  pinCategory: 'rusak' | 'usulan' | 'selesai';
  createdAt: string;
  updatedAt: string;
  reporterName: string;
  reporterPhone?: string;
  complaintPhotoUrl?: string;
  timeline: TimelineEvent[];
  eparkir?: Record<string, unknown>;
  infrastructure?: Record<string, unknown>;
  kir?: Record<string, unknown>;
}

interface KirSlotRecord {
  slot: string;
  remaining: number;
  total: number;
  lane: string;
}

interface DbState {
  officers: OfficerRecord[];
  trafficInfos: TrafficInfoRecord[];
  tickets: TicketRecord[];
  kirSlots: KirSlotRecord[];
}

function createDefaultOperatorInti(): OfficerRecord {
  const initialPassword =
    process.env.SIPERHUB_DEFAULT_OPERATOR_PASSWORD?.trim() || 'Dishub2026!';
  const { salt, hash } = hashPassword(initialPassword);
  return {
    id: 'PTG-001',
    username: 'operator_inti',
    fullName: 'Operator Inti',
    nip: '198801012015031001',
    unit: 'Kepala Admin Dishub Kota Bengkulu',
    role: 'admin',
    active: true,
    salt,
    passwordHash: hash,
    createdAt: 'Sistem Default',
  };
}

function createSeedState(): DbState {
  return {
    officers: [createDefaultOperatorInti()],
    trafficInfos: [
      {
        id: 'trf-01',
        kind: 'rekayasa',
        category: 'Pengalihan Arus',
        title: 'Pengalihan Arus Jl. Suprapto – Simpang Lima',
        summary:
          'Pengalihan arus satu arah ke Jl. KZ Abidin II pukul 08:00–17:00 WIB selama pemeliharaan marka jalan dan kalibrasi APILL.',
        effectiveWindow: 'Hari ini · 08:00–17:00 WIB',
        corridor: 'Koridor Simpang Lima Ratu Samban',
        published: true,
        authorName: 'Pusat Pengendali Lalin Dishub',
        updatedAt: '05 Des 2026 · 07:30 WIB',
      },
      {
        id: 'trf-02',
        kind: 'rekayasa',
        category: 'Buka-Tutup Jalur',
        title: 'Sistem Buka-Tutup Jl. Pariwisata Pantai Panjang KM 2',
        summary:
          'Diberlakukan buka-tutup jalur bergantian setiap 15 menit pada sisi barat untuk pemasangan guardrail dan cermin tikungan.',
        effectiveWindow: '05–07 Des 2026 · 09:00–15:00 WIB',
        corridor: 'Ruas Pantai Panjang – Pasir Putih',
        published: true,
        authorName: 'Tim Rekayasa Lalu Lintas',
        updatedAt: '05 Des 2026 · 08:00 WIB',
      },
      {
        id: 'trf-03',
        kind: 'kuota_kir',
        category: 'Info Layanan KIR',
        title: 'Kuota Antrean Uji KIR UPTD Pagar Dewa',
        summary:
          'Tersedia 18 dari 60 slot layanan hari ini untuk Uji Berkala, Uji Pertama, dan Mutasi Kendaraan.',
        effectiveWindow: 'Tutup Pendaftaran 15:00 WIB',
        corridor: 'UPTD PKB Jl. Adam Malik',
        published: true,
        authorName: 'UPTD PKB Pagar Dewa',
        updatedAt: '05 Des 2026 · 07:00 WIB',
      },
    ],
    kirSlots: [
      { slot: '08:00 - 09:00 WIB', remaining: 2, total: 12, lane: 'Lajur Uji 1' },
      { slot: '09:00 - 10:00 WIB', remaining: 4, total: 12, lane: 'Lajur Uji 1' },
      { slot: '10:00 - 11:00 WIB', remaining: 5, total: 12, lane: 'Lajur Uji 1' },
      { slot: '13:00 - 14:00 WIB', remaining: 4, total: 12, lane: 'Lajur Uji 1' },
      { slot: '14:00 - 15:00 WIB', remaining: 3, total: 12, lane: 'Lajur Uji 1' },
    ],
    tickets: [],
  };
}

function loadState(): DbState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = createSeedState();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DbState>;
    const seed = createSeedState();
    const loadedOfficers =
      Array.isArray(parsed.officers) && parsed.officers.length > 0
        ? parsed.officers
        : [createDefaultOperatorInti()];
    return {
      officers: loadedOfficers,
      trafficInfos: Array.isArray(parsed.trafficInfos)
        ? parsed.trafficInfos
        : seed.trafficInfos,
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : seed.tickets,
      kirSlots: Array.isArray(parsed.kirSlots)
        ? parsed.kirSlots.map((slot) => ({ ...slot, lane: 'Lajur Uji 1' }))
        : seed.kirSlots,
    };
  } catch {
    return createSeedState();
  }
}

let dbState: DbState = loadState();

function persistState() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbState, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

// SSE client registry
const sseClients = new Set<Response>();

function broadcastEvent(event: string, payload: unknown) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

function hashPassword(password: string, existingSalt?: string) {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

interface SessionPayload {
  officerId: string;
  username: string;
  role: 'admin' | 'petugas';
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeImageUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function formatNowLabel(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hari ini · ${hh}:${mm} WIB`;
}

function stripOfficerSecrets(o: OfficerRecord) {
  return {
    id: o.id,
    username: o.username,
    fullName: o.fullName,
    nip: o.nip,
    unit: o.unit,
    role: o.role,
    active: o.active,
    createdAt: o.createdAt,
  };
}

interface AuthedRequest extends Request {
  officer?: {
    id: string;
    username: string;
    fullName: string;
    nip: string;
    unit: string;
    role: 'admin' | 'petugas';
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autentikasi petugas diperlukan.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi login telah berakhir atau tidak valid.' });
    return;
  }

  if (payload.officerId === 'env-admin') {
    req.officer = {
      id: 'env-admin',
      username: 'admin-pusat',
      fullName: 'Administrator Pusat Dishub',
      nip: '198501012010011001',
      unit: 'Sekretariat Dinas Perhubungan',
      role: 'admin',
    };
    next();
    return;
  }

  const officer = dbState.officers.find((o) => o.id === payload.officerId);
  if (!officer || !officer.active) {
    res.status(403).json({ error: 'Akun petugas tidak ditemukan atau sudah dinonaktifkan.' });
    return;
  }

  req.officer = {
    id: officer.id,
    username: officer.username,
    fullName: officer.fullName,
    nip: officer.nip,
    unit: officer.unit,
    role: officer.role,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.officer || req.officer.role !== 'admin') {
    res.status(403).json({ error: 'Akses ini khusus untuk Admin Petugas.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  const envPasscode = (process.env.SIPERHUB_ADMIN_PASSCODE || '').trim();

  // ---- PUBLIC STATE & REAL-TIME SSE ----
  app.get('/api/public/state', (_req, res) => {
    const publishedTraffic = dbState.trafficInfos.filter((t) => t.published);
    const activeCount = dbState.officers.filter((o) => o.active).length;
    res.json({
      tickets: dbState.tickets,
      trafficInfos: publishedTraffic,
      kirSlots: dbState.kirSlots,
      authMeta: {
        hasClaimedAdmin: dbState.officers.some((o) => o.role === 'admin'),
        envPasscodeConfigured: envPasscode.length > 0,
        activeOfficerCount: activeCount,
        maxActiveOfficers: MAX_ACTIVE_OFFICERS,
      },
    });
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        trafficInfos: dbState.trafficInfos.filter((t) => t.published),
        tickets: dbState.tickets,
        kirSlots: dbState.kirSlots,
      })}\n\n`
    );

    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Public submission (no login required)
  app.post('/api/public/tickets', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 800) : '';
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 180) : '';
    const district =
      typeof body.district === 'string' ? body.district.trim().slice(0, 80) : 'Kota Bengkulu';
    const reporterName =
      typeof body.reporterName === 'string' && body.reporterName.trim()
        ? body.reporterName.trim().slice(0, 80)
        : 'Warga Kota Bengkulu';
    const reporterPhone =
      typeof body.reporterPhone === 'string' ? body.reporterPhone.trim().slice(0, 30) : undefined;

    const category = body.category;
    const allowedCategories = [
      'eparkir',
      'perlengkapan_jalan',
      'pju',
      'uji_kir',
      'pengaduan_umum',
    ];
    if (typeof category !== 'string' || !allowedCategories.includes(category)) {
      res.status(400).json({ error: 'Kategori layanan tidak valid.' });
      return;
    }

    const coords = body.coordinates as { lat?: unknown; lng?: unknown } | undefined;
    const lat = typeof coords?.lat === 'number' && Number.isFinite(coords.lat) ? coords.lat : -3.7928;
    const lng = typeof coords?.lng === 'number' && Number.isFinite(coords.lng) ? coords.lng : 102.2608;
    if (lat < -11 || lat > 6 || lng < 94 || lng > 142) {
      res.status(400).json({ error: 'Koordinat lokasi berada di luar jangkauan wilayah.' });
      return;
    }

    if (!title || !address) {
      res.status(400).json({ error: 'Judul laporan dan alamat lokasi wajib diisi.' });
      return;
    }

    const nowLabel = formatNowLabel();
    const newId = `SPH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const pinCategory =
      body.pinCategory === 'rusak' || body.pinCategory === 'usulan'
        ? body.pinCategory
        : category === 'pengaduan_umum'
        ? 'rusak'
        : 'usulan';

    const complaintPhotoUrl = sanitizeImageUrl(body.complaintPhotoUrl);

    let eparkirObj: Record<string, unknown> | undefined;
    if (category === 'eparkir' && body.eparkir && typeof body.eparkir === 'object') {
      const ep = body.eparkir as Record<string, unknown>;
      eparkirObj = {
        ...ep,
        photoUrl: sanitizeImageUrl(ep.photoUrl),
      };
    }

    let infraObj: Record<string, unknown> | undefined;
    if (
      (category === 'pju' || category === 'perlengkapan_jalan') &&
      body.infrastructure &&
      typeof body.infrastructure === 'object'
    ) {
      const inf = body.infrastructure as Record<string, unknown>;
      infraObj = {
        ...inf,
        geotagPhotoUrl: sanitizeImageUrl(inf.geotagPhotoUrl),
        beforePhotoUrl: sanitizeImageUrl(inf.beforePhotoUrl),
      };
    }

    let kirObj: Record<string, unknown> | undefined;
    if (category === 'uji_kir' && body.kir && typeof body.kir === 'object') {
      const kirRaw = body.kir as Record<string, unknown>;
      kirObj = {
        ...kirRaw,
        laneNumber: 'Lajur Uji 1',
        vehiclePhotoUrl: sanitizeImageUrl(kirRaw.vehiclePhotoUrl),
      };
      const timeSlot = typeof kirObj.timeSlot === 'string' ? kirObj.timeSlot : '';
      dbState.kirSlots = dbState.kirSlots.map((s) =>
        s.slot === timeSlot && s.remaining > 0 ? { ...s, remaining: s.remaining - 1 } : s
      );
    }

    const ticket: TicketRecord = {
      id: newId,
      category: category as TicketRecord['category'],
      title,
      description: description || `Laporan dari ${reporterName} di ${address}.`,
      address,
      district,
      coordinates: { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) },
      stage: 'Diterima',
      pinCategory,
      createdAt: nowLabel,
      updatedAt: nowLabel,
      reporterName,
      reporterPhone,
      complaintPhotoUrl,
      timeline: [
        {
          stage: 'Diterima',
          timestamp: nowLabel,
          note: `Laporan publik diterima sistem dengan koordinat (${lat.toFixed(5)}, ${lng.toFixed(
            5
          )}).`,
        },
      ],
      eparkir: eparkirObj,
      infrastructure: infraObj,
      kir: kirObj,
    };

    dbState.tickets = [ticket, ...dbState.tickets];
    persistState();

    broadcastEvent('tickets:updated', { tickets: dbState.tickets, kirSlots: dbState.kirSlots });
    res.status(201).json({ ticket, kirSlots: dbState.kirSlots });
  });

  // ---- AUTHENTICATION & OFFICER ACCOUNT MANAGEMENT ----
  app.get('/api/auth/status', (_req, res) => {
    const activeCount = dbState.officers.filter((o) => o.active).length;
    res.json({
      hasClaimedAdmin: dbState.officers.some((o) => o.role === 'admin'),
      envPasscodeConfigured: envPasscode.length > 0,
      activeOfficerCount: activeCount,
      maxActiveOfficers: MAX_ACTIVE_OFFICERS,
    });
  });

  app.post('/api/auth/bootstrap', (req, res) => {
    if (envPasscode.length > 0) {
      res.status(403).json({
        error: 'Passcode admin server sudah dikonfigurasi. Gunakan formulir login.',
      });
      return;
    }
    if (dbState.officers.some((o) => o.role === 'admin')) {
      res.status(403).json({
        error: 'Akun Admin utama sudah diaktivasi sebelumnya. Silakan login.',
      });
      return;
    }

    const activeCount = dbState.officers.filter((o) => o.active).length;
    if (activeCount >= MAX_ACTIVE_OFFICERS) {
      res.status(409).json({
        error: `Batas maksimal ${MAX_ACTIVE_OFFICERS} akun petugas aktif telah tercapai.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const nip = typeof body.nip === 'string' ? body.nip.trim() : '';
    const unit =
      typeof body.unit === 'string' && body.unit.trim()
        ? body.unit.trim()
        : 'Koordinator Lapangan Dishub';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({
        error: 'Username harus 3–32 karakter (huruf kecil, angka, titik, atau strip).',
      });
      return;
    }
    if (fullName.length < 3) {
      res.status(400).json({ error: 'Nama lengkap minimal 3 karakter.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Kata sandi minimal 8 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const adminOfficer: OfficerRecord = {
      id: `PTG-${String(dbState.officers.length + 1).padStart(3, '0')}`,
      username,
      fullName,
      nip: nip || '199004122015031002',
      unit,
      role: 'admin',
      active: true,
      salt,
      passwordHash: hash,
      createdAt: formatNowLabel(),
    };

    dbState.officers = [adminOfficer];
    persistState();

    const token = signSessionToken({
      officerId: adminOfficer.id,
      username: adminOfficer.username,
      role: adminOfficer.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.status(201).json({
      token,
      officer: stripOfficerSecrets(adminOfficer),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Username dan kata sandi wajib diisi.' });
      return;
    }

    // Optional server env passcode override for admin
    if (envPasscode.length > 0 && (!username || username === 'admin')) {
      const a = Buffer.from(password, 'utf-8');
      const b = Buffer.from(envPasscode, 'utf-8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const token = signSessionToken({
          officerId: 'env-admin',
          username: 'admin-pusat',
          role: 'admin',
          exp: Date.now() + 1000 * 60 * 60 * 12,
        });
        res.json({
          token,
          officer: {
            id: 'env-admin',
            username: 'admin-pusat',
            fullName: 'Administrator Pusat Dishub',
            nip: '198501012010011001',
            unit: 'Sekretariat Dinas Perhubungan',
            role: 'admin',
            active: true,
            createdAt: 'Sistem',
          },
        });
        return;
      }
    }

    const officer = dbState.officers.find((o) => o.username === username);
    if (!officer || !verifyPassword(password, officer.salt, officer.passwordHash)) {
      res.status(401).json({ error: 'Username atau kata sandi petugas tidak sesuai.' });
      return;
    }
    if (!officer.active) {
      res.status(403).json({
        error: 'Akun petugas ini sedang dinonaktifkan oleh Admin.',
      });
      return;
    }

    const token = signSessionToken({
      officerId: officer.id,
      username: officer.username,
      role: officer.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({
      token,
      officer: stripOfficerSecrets(officer),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ officer: req.officer });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    if (!req.officer || req.officer.id === 'env-admin') {
      res.status(400).json({
        error: 'Akun passcode server hanya dapat diubah melalui Secrets environment.',
      });
      return;
    }

    const officer = dbState.officers.find((o) => o.id === req.officer?.id);
    if (!officer || !officer.active) {
      res.status(404).json({ error: 'Akun petugas tidak ditemukan atau tidak aktif.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Password lama dan password baru wajib diisi.' });
      return;
    }

    if (!verifyPassword(currentPassword, officer.salt, officer.passwordHash)) {
      res.status(401).json({ error: 'Password lama tidak sesuai.' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    officer.salt = salt;
    officer.passwordHash = hash;
    persistState();

    res.json({
      ok: true,
      message: 'Password berhasil diperbarui. Login berikutnya wajib menggunakan password baru.',
    });
  });

  // ---- OFFICER ACCOUNT MANAGEMENT (HARD CAP: 12 ACTIVE ACCOUNTS) ----
  app.get('/api/officers', requireAuth, (_req, res) => {
    const activeCount = dbState.officers.filter((o) => o.active).length;
    res.json({
      officers: dbState.officers.map(stripOfficerSecrets),
      activeCount,
      maxActive: MAX_ACTIVE_OFFICERS,
    });
  });

  app.post('/api/officers', requireAuth, requireAdmin, (req, res) => {
    const activeCount = dbState.officers.filter((o) => o.active).length;
    if (activeCount >= MAX_ACTIVE_OFFICERS) {
      res.status(409).json({
        error: `Pendaftaran ditolak: jumlah akun petugas aktif sudah mencapai batas maksimal ${MAX_ACTIVE_OFFICERS} akun.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 80) : '';
    const nip = typeof body.nip === 'string' ? body.nip.trim().slice(0, 30) : '';
    const unit =
      typeof body.unit === 'string' && body.unit.trim()
        ? body.unit.trim().slice(0, 80)
        : 'Tim Teknis Lapangan';
    const role = body.role === 'admin' ? 'admin' : 'petugas';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({
        error: 'Username harus 3–32 karakter (huruf kecil, angka, titik, atau strip).',
      });
      return;
    }
    if (fullName.length < 3) {
      res.status(400).json({ error: 'Nama lengkap minimal 3 karakter.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Kata sandi petugas minimal 8 karakter.' });
      return;
    }
    if (dbState.officers.some((o) => o.username === username)) {
      res.status(409).json({ error: `Username "${username}" sudah terdaftar.` });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const nextNum =
      dbState.officers.reduce((max, o) => {
        const m = /^PTG-(\d+)$/.exec(o.id);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 0) + 1;

    const newOfficer: OfficerRecord = {
      id: `PTG-${String(nextNum).padStart(3, '0')}`,
      username,
      fullName,
      nip: nip || `199201${String(nextNum).padStart(2, '0')}2019031001`,
      unit,
      role,
      active: true,
      salt,
      passwordHash: hash,
      createdAt: formatNowLabel(),
    };

    dbState.officers = [...dbState.officers, newOfficer];
    persistState();

    const newActiveCount = dbState.officers.filter((o) => o.active).length;
    res.status(201).json({
      officer: stripOfficerSecrets(newOfficer),
      activeCount: newActiveCount,
      maxActive: MAX_ACTIVE_OFFICERS,
    });
  });

  app.patch('/api/officers/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const id = req.params.id;
    const target = dbState.officers.find((o) => o.id === id);
    if (!target) {
      res.status(404).json({ error: 'Akun petugas tidak ditemukan.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (typeof body.active === 'boolean') {
      if (body.active && !target.active) {
        const activeCount = dbState.officers.filter((o) => o.active).length;
        if (activeCount >= MAX_ACTIVE_OFFICERS) {
          res.status(409).json({
            error: `Gagal mengaktifkan akun: batas maksimal ${MAX_ACTIVE_OFFICERS} akun aktif telah tercapai.`,
          });
          return;
        }
      }
      if (!body.active && req.officer?.id === target.id) {
        res.status(400).json({ error: 'Tidak dapat menonaktifkan akun Anda sendiri.' });
        return;
      }
      target.active = body.active;
    }

    if (typeof body.fullName === 'string' && body.fullName.trim().length >= 3) {
      target.fullName = body.fullName.trim().slice(0, 80);
    }
    if (typeof body.unit === 'string' && body.unit.trim()) {
      target.unit = body.unit.trim().slice(0, 80);
    }
    if (body.role === 'admin' || body.role === 'petugas') {
      target.role = body.role;
    }
    if (typeof body.password === 'string' && body.password.length >= 8) {
      const { salt, hash } = hashPassword(body.password);
      target.salt = salt;
      target.passwordHash = hash;
    }

    persistState();
    const activeCount = dbState.officers.filter((o) => o.active).length;
    res.json({
      officer: stripOfficerSecrets(target),
      activeCount,
      maxActive: MAX_ACTIVE_OFFICERS,
    });
  });

  app.delete('/api/officers/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const id = req.params.id;
    if (req.officer?.id === id) {
      res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang login.' });
      return;
    }
    const exists = dbState.officers.some((o) => o.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Akun petugas tidak ditemukan.' });
      return;
    }
    dbState.officers = dbState.officers.filter((o) => o.id !== id);
    persistState();
    const activeCount = dbState.officers.filter((o) => o.active).length;
    res.json({ ok: true, activeCount, maxActive: MAX_ACTIVE_OFFICERS });
  });

  // ---- OFFICER: TRAFFIC ENGINEERING REAL-TIME MANAGEMENT ----
  app.get('/api/officer/traffic-infos', requireAuth, (_req, res) => {
    res.json({ trafficInfos: dbState.trafficInfos });
  });

  app.post('/api/officer/traffic-infos', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 800) : '';
    const corridor =
      typeof body.corridor === 'string' && body.corridor.trim()
        ? body.corridor.trim().slice(0, 120)
        : 'Kota Bengkulu';
    const effectiveWindow =
      typeof body.effectiveWindow === 'string' && body.effectiveWindow.trim()
        ? body.effectiveWindow.trim().slice(0, 80)
        : 'Berlaku segera';
    const allowedCats = [
      'Penutupan Jalan',
      'Pengalihan Arus',
      'Buka-Tutup Jalur',
      'Info Layanan KIR',
    ];
    const category =
      typeof body.category === 'string' && allowedCats.includes(body.category)
        ? (body.category as TrafficInfoRecord['category'])
        : 'Pengalihan Arus';
    const published = typeof body.published === 'boolean' ? body.published : true;

    if (!title || !summary) {
      res.status(400).json({ error: 'Judul dan isi informasi rekayasa lalu lintas wajib diisi.' });
      return;
    }

    const record: TrafficInfoRecord = {
      id: `trf-${Date.now()}`,
      kind: category === 'Info Layanan KIR' ? 'kuota_kir' : 'rekayasa',
      category,
      title,
      summary,
      corridor,
      effectiveWindow,
      published,
      authorName: req.officer?.fullName || 'Petugas Dishub',
      updatedAt: formatNowLabel(),
    };

    dbState.trafficInfos = [record, ...dbState.trafficInfos];
    persistState();

    broadcastEvent('traffic:updated', {
      trafficInfos: dbState.trafficInfos.filter((t) => t.published),
    });

    res.status(201).json({ item: record, allTrafficInfos: dbState.trafficInfos });
  });

  app.patch('/api/officer/traffic-infos/:id', requireAuth, (req: AuthedRequest, res) => {
    const target = dbState.trafficInfos.find((t) => t.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Informasi rekayasa lalu lintas tidak ditemukan.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (typeof body.title === 'string' && body.title.trim()) {
      target.title = body.title.trim().slice(0, 140);
    }
    if (typeof body.summary === 'string' && body.summary.trim()) {
      target.summary = body.summary.trim().slice(0, 800);
    }
    if (typeof body.corridor === 'string' && body.corridor.trim()) {
      target.corridor = body.corridor.trim().slice(0, 120);
    }
    if (typeof body.effectiveWindow === 'string' && body.effectiveWindow.trim()) {
      target.effectiveWindow = body.effectiveWindow.trim().slice(0, 80);
    }
    if (
      typeof body.category === 'string' &&
      ['Penutupan Jalan', 'Pengalihan Arus', 'Buka-Tutup Jalur', 'Info Layanan KIR'].includes(
        body.category
      )
    ) {
      target.category = body.category as TrafficInfoRecord['category'];
      target.kind = target.category === 'Info Layanan KIR' ? 'kuota_kir' : 'rekayasa';
    }
    if (typeof body.published === 'boolean') {
      target.published = body.published;
    }
    target.authorName = req.officer?.fullName || target.authorName;
    target.updatedAt = formatNowLabel();

    persistState();
    broadcastEvent('traffic:updated', {
      trafficInfos: dbState.trafficInfos.filter((t) => t.published),
    });

    res.json({ item: target, allTrafficInfos: dbState.trafficInfos });
  });

  app.delete('/api/officer/traffic-infos/:id', requireAuth, (req, res) => {
    const exists = dbState.trafficInfos.some((t) => t.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Data informasi tidak ditemukan.' });
      return;
    }
    dbState.trafficInfos = dbState.trafficInfos.filter((t) => t.id !== req.params.id);
    persistState();

    broadcastEvent('traffic:updated', {
      trafficInfos: dbState.trafficInfos.filter((t) => t.published),
    });

    res.json({ ok: true, allTrafficInfos: dbState.trafficInfos });
  });

  // ---- OFFICER: TICKET MANAGEMENT ----
  app.patch('/api/officer/tickets/:id/assign', requireAuth, (req, res) => {
    const ticket = dbState.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Tiket tidak ditemukan.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const officerName =
      typeof body.officerName === 'string' ? body.officerName.trim().slice(0, 80) : '';
    const officerUnit =
      typeof body.officerUnit === 'string' ? body.officerUnit.trim().slice(0, 80) : '';

    if (!officerName) {
      res.status(400).json({ error: 'Nama petugas wajib dipilih.' });
      return;
    }

    const nowLabel = formatNowLabel();
    const nextStage = ticket.stage === 'Diterima' ? 'Survei/Proses' : ticket.stage;
    ticket.stage = nextStage;
    ticket.updatedAt = nowLabel;
    ticket.infrastructure = {
      ...(ticket.infrastructure || {}),
      assignedOfficer: officerName,
      officerUnit,
    };
    ticket.timeline.push({
      stage: nextStage,
      timestamp: nowLabel,
      note: `${officerName} (${officerUnit}) ditugaskan untuk penanganan lapangan.`,
    });

    persistState();
    broadcastEvent('tickets:updated', { tickets: dbState.tickets, kirSlots: dbState.kirSlots });
    res.json({ ticket });
  });

  app.patch('/api/officer/tickets/:id/before-after', requireAuth, (req, res) => {
    const ticket = dbState.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Tiket tidak ditemukan.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const beforeUrl = sanitizeImageUrl(body.beforeUrl);
    const afterUrl = sanitizeImageUrl(body.afterUrl);
    const markDone = Boolean(body.markDone);

    const nowLabel = formatNowLabel();
    const nextStage = markDone ? 'Selesai' : ticket.stage;
    ticket.stage = nextStage;
    if (markDone) ticket.pinCategory = 'selesai';
    ticket.updatedAt = nowLabel;
    ticket.infrastructure = {
      ...(ticket.infrastructure || {}),
      beforePhotoUrl: beforeUrl,
      afterPhotoUrl: afterUrl,
    };
    ticket.timeline.push({
      stage: nextStage,
      timestamp: nowLabel,
      note: markDone
        ? 'Dokumentasi foto Before-After diunggah dan pekerjaan dinyatakan selesai.'
        : 'Dokumentasi foto lapangan diperbarui oleh petugas.',
    });

    persistState();
    broadcastEvent('tickets:updated', { tickets: dbState.tickets, kirSlots: dbState.kirSlots });
    res.json({ ticket });
  });

  app.patch('/api/officer/tickets/:id/eparkir-verify', requireAuth, (req, res) => {
    const ticket = dbState.tickets.find((t) => t.id === req.params.id);
    if (!ticket || !ticket.eparkir) {
      res.status(404).json({ error: 'Tiket E-Parkir tidak ditemukan.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const status = body.status;
    if (
      status !== 'Berkas Lengkap' &&
      status !== 'Perlu Revisi' &&
      status !== 'Disetujui'
    ) {
      res.status(400).json({ error: 'Status verifikasi tidak valid.' });
      return;
    }
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 400) : '';
    const nowLabel = formatNowLabel();
    const approved = status === 'Disetujui';
    const nextStage = approved ? 'Selesai' : 'Survei/Proses';

    ticket.stage = nextStage;
    ticket.pinCategory = approved ? 'selesai' : 'usulan';
    ticket.updatedAt = nowLabel;
    ticket.eparkir = {
      ...ticket.eparkir,
      verificationStatus: status,
      verificationNotes: notes,
    };
    ticket.timeline.push({
      stage: nextStage,
      timestamp: nowLabel,
      note: `Verifikasi E-Parkir: ${status}. ${notes}`,
    });

    persistState();
    broadcastEvent('tickets:updated', { tickets: dbState.tickets, kirSlots: dbState.kirSlots });
    res.json({ ticket });
  });

  app.patch('/api/officer/tickets/:id/kir-inspection', requireAuth, (req, res) => {
    const ticket = dbState.tickets.find((t) => t.id === req.params.id);
    if (!ticket || !ticket.kir) {
      res.status(404).json({ error: 'Tiket Uji KIR tidak ditemukan.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const inspection = body.inspection as Record<string, unknown> | undefined;
    if (!inspection) {
      res.status(400).json({ error: 'Data hasil pemeriksaan alat Uji KIR diperlukan.' });
      return;
    }

    const passed = inspection.result === 'Lulus Uji';
    const nowLabel = formatNowLabel();
    const nextStage = passed ? 'Selesai' : 'Survei/Proses';

    ticket.stage = nextStage;
    ticket.pinCategory = passed ? 'selesai' : 'rusak';
    ticket.updatedAt = nowLabel;
    ticket.kir = {
      ...ticket.kir,
      inspection,
    };
    ticket.timeline.push({
      stage: nextStage,
      timestamp: nowLabel,
      note: `Hasil Alat Uji KIR: ${String(inspection.result)} (CO ${String(
        inspection.emisiCoPercent
      )}%, Rem ${String(inspection.dayaRemDepanPercent)}%/${String(
        inspection.dayaRemBelakangPercent
      )}%).`,
    });

    persistState();
    broadcastEvent('tickets:updated', { tickets: dbState.tickets, kirSlots: dbState.kirSlots });
    res.json({ ticket });
  });

  // ---- VITE DEV MIDDLEWARE OR PRODUCTION STATIC ----
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIPERHUB server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SIPERHUB server:', err);
  process.exit(1);
});
