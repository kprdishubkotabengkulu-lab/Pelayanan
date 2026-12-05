import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { OfficerAccount } from '../../types/siperhub';
import { siperhubApi } from '../../services/api';

interface OfficerAccountsPanelProps {
  token: string;
  currentOfficer: OfficerAccount;
  officers: OfficerAccount[];
  activeCount: number;
  maxActive: number;
  onOfficersChanged: (officers: OfficerAccount[], activeCount: number) => void;
}

export const OfficerAccountsPanel: React.FC<OfficerAccountsPanelProps> = ({
  token,
  currentOfficer,
  officers,
  activeCount,
  maxActive,
  onOfficersChanged,
}) => {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [nip, setNip] = useState('');
  const [unit, setUnit] = useState('Tim Teknis PJU & Jalan');
  const [role, setRole] = useState<'petugas' | 'admin'>('petugas');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isCapReached = activeCount >= maxActive;
  const isAdmin = currentOfficer.role === 'admin';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await siperhubApi.createOfficer(token, {
        username,
        fullName,
        nip,
        unit,
        role,
        password,
      });
      onOfficersChanged([...officers, res.officer], res.activeCount);
      setFeedback(`Akun petugas ${res.officer.fullName} berhasil dibuat (${res.activeCount}/${maxActive}).`);
      setUsername('');
      setFullName('');
      setNip('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun petugas.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (target: OfficerAccount) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await siperhubApi.updateOfficer(token, target.id, {
        active: !target.active,
      });
      onOfficersChanged(
        officers.map((o) => (o.id === target.id ? res.officer : o)),
        res.activeCount
      );
      setFeedback(
        `Status akun ${target.fullName} diubah menjadi ${res.officer.active ? 'Aktif' : 'Nonaktif'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status akun.');
    }
  };

  const handleDelete = async (target: OfficerAccount) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await siperhubApi.deleteOfficer(token, target.id);
      onOfficersChanged(
        officers.filter((o) => o.id !== target.id),
        res.activeCount
      );
      setFeedback(`Akun ${target.fullName} telah dihapus.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus akun.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Capacity Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B1F3A] text-amber-300 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">
              Manajemen Akun Petugas Lapangan
            </h3>
            <p className="text-xs text-slate-600">
              Kebijakan akses terbatas: maksimal <span className="font-semibold">{maxActive} akun aktif</span>. Pendaftaran akun baru ke-13 ditolak otomatis oleh server.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Kuota Akun Aktif</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                isCapReached ? 'text-red-700' : 'text-[#0B1F3A]'
              }`}
            >
              {activeCount} / {maxActive}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full transition-all ${
                isCapReached ? 'bg-red-600' : 'bg-[#0B1F3A]'
              }`}
              style={{ width: `${Math.min(100, (activeCount / maxActive) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {isCapReached && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 text-xs text-red-900">
          <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Batas Maksimal {maxActive} Akun Petugas Aktif Tercapai</p>
            <p className="mt-0.5 text-red-800">
              Sistem menolak pembuatan atau pengaktifan akun baru. Nonaktifkan atau hapus salah satu akun petugas di tabel bawah untuk membuka slot baru.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2 text-xs text-red-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex items-start gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Create New Officer Form */}
        <form
          onSubmit={handleCreate}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
        >
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#0B1F3A]" />
            <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
              Daftarkan Akun Petugas Baru
            </h4>
          </div>

          {!isAdmin ? (
            <p className="text-xs text-slate-600 py-4">
              Anda masuk sebagai Petugas Lapangan. Hanya akun dengan peran Admin yang dapat menambah atau menonaktifkan akun petugas lain.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nama petugas"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    NIP / ID Petugas
                  </label>
                  <input
                    type="text"
                    placeholder="199402112020031002"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Username Login
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="rizky.pju"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 px-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Peran Akses
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'petugas' | 'admin')}
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  >
                    <option value="petugas">Petugas Lapangan</option>
                    <option value="admin">Admin Koordinator</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Unit Penugasan
                </label>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Kata Sandi Awal (Min. 8 Karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || isCapReached}
                className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#122D52] disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
              >
                {isCapReached
                  ? `Kuota Penuh (${activeCount}/${maxActive} Akun Aktif)`
                  : submitting
                  ? 'Mendaftarkan...'
                  : 'Simpan & Aktifkan Akun Petugas'}
              </button>
            </>
          )}
        </form>

        {/* Officers Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">ID / Username</th>
                <th className="py-3 px-4">Nama & Unit</th>
                <th className="py-3 px-4">Peran</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {officers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                    Belum ada daftar akun petugas tersimpan.
                  </td>
                </tr>
              ) : (
                officers.map((off) => {
                  const isSelf = off.id === currentOfficer.id;
                  return (
                    <tr key={off.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#0B1F3A]">{off.username}</p>
                        <p className="font-mono text-[11px] text-slate-500">{off.id}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{off.fullName}</p>
                        <p className="text-[11px] text-slate-500">
                          {off.unit} · NIP {off.nip}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">
                        {off.role === 'admin' ? 'Admin' : 'Petugas'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            off.active ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {off.active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isAdmin && !isSelf ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(off)}
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0B1F3A] hover:border-[#0B1F3A]"
                            >
                              {off.active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(off)}
                              className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-red-700 hover:bg-red-50 inline-flex items-center justify-center"
                              aria-label={`Hapus ${off.fullName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{isSelf ? 'Akun Anda' : 'Terbatas'}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
