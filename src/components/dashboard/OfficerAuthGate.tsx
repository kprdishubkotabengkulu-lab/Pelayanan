import React, { useState } from 'react';
import { AlertCircle, KeyRound, Lock, ShieldCheck, Users } from 'lucide-react';
import { AuthMeta, OfficerAccount } from '../../types/siperhub';
import { siperhubApi } from '../../services/api';

interface OfficerAuthGateProps {
  authMeta: AuthMeta;
  onAuthenticated: (token: string, officer: OfficerAccount) => void;
  onBackToPublic: () => void;
}

export const OfficerAuthGate: React.FC<OfficerAuthGateProps> = ({
  authMeta,
  onAuthenticated,
  onBackToPublic,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await siperhubApi.loginOfficer(username, password);
      onAuthenticated(res.token, res.officer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke dashboard.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
      {/* Left Info Column */}
      <div className="md:col-span-5 bg-[#0B1F3A] text-white p-7 flex flex-col justify-between space-y-6">
        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAB308] text-[#0B1F3A] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-amber-300">
            Portal Autentikasi Petugas Dishub
          </p>
          <h2 className="font-display text-xl font-bold leading-snug">
            Akses Dashboard Operator Inti & Petugas
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Masuk sebagai Operator Inti atau petugas lapangan terdaftar untuk mengelola akun petugas, mempublikasikan informasi rekayasa lalu lintas, dan memverifikasi tiket layanan.
          </p>
        </div>

        <div className="space-y-3 pt-4 border-t border-white/15 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-slate-200">
              <Users className="w-4 h-4 text-amber-300" />
              <span>Kuota Akun Petugas Aktif</span>
            </span>
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {authMeta.activeOfficerCount} / {authMeta.maxActiveOfficers}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Sistem membatasi maksimal {authMeta.maxActiveOfficers} akun petugas aktif secara bersamaan demi keamanan akses operasional.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="md:col-span-7 p-7 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
              Login Petugas / Operator Inti
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Masukkan username (mis. <span className="font-mono font-semibold">operator_inti</span>) dan kata sandi petugas Dinas Perhubungan.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Username Petugas / Operator Inti
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required={!authMeta.envPasscodeConfigured}
                placeholder="operator_inti"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#122D52] disabled:opacity-60"
          >
            {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard Petugas'}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Gunakan akun Operator Inti atau akun petugas terdaftar.</span>
          <button
            type="button"
            onClick={onBackToPublic}
            className="font-semibold text-[#0B1F3A] hover:underline whitespace-nowrap"
          >
            Kembali ke Halaman Utama
          </button>
        </div>
      </div>
    </div>
  );
};
