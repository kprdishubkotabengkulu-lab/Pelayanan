import React, { useState } from 'react';
import { ShieldCheck, UserPlus, X } from 'lucide-react';
import { GoogleUser } from '../../types/siperhub';

interface CitizenGoogleLoginViewProps {
  onGoogleLogin: (user: GoogleUser) => void;
  onOpenOfficerLogin: () => void;
}

const PRESET_GOOGLE_ACCOUNTS: GoogleUser[] = [
  { name: 'Una Wijaya', email: 'unawijayase@gmail.com' },
  { name: 'Budi Pratama', email: 'budi.pratama@gmail.com' },
  { name: 'Sari Rahayu', email: 'sari.rahayu@gmail.com' },
];

function GoogleLogoIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export const CitizenGoogleLoginView: React.FC<CitizenGoogleLoginViewProps> = ({
  onGoogleLogin,
  onOpenOfficerLogin,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [useCustomAccount, setUseCustomAccount] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const trimmedEmail = customEmail.trim();
    if (!trimmedName || !trimmedEmail) return;
    onGoogleLogin({ name: trimmedName, email: trimmedEmail });
    setPickerOpen(false);
  };

  return (
    <div className="max-w-4xl mx-auto my-4 md:my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
      {/* Left Brand Column (Matching SIPERHUB Navy & Safety Yellow palette) */}
      <div className="md:col-span-5 bg-[#0B1F3A] text-white p-7 flex flex-col justify-between space-y-6">
        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAB308] text-[#0B1F3A] flex items-center justify-center font-display font-extrabold text-lg">
            S
          </div>
          <p className="text-xs font-semibold text-amber-300">
            Dinas Perhubungan Kota Bengkulu
          </p>
          <h2 className="font-display text-2xl font-bold leading-snug text-white">
            SIPERHUB Terpadu
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Layanan pengaduan infrastruktur jalan, lapor & pasang PJU, pengajuan titik E-Parkir, pemantauan peta lokasi, informasi rekayasa lalu lintas, serta booking Uji KIR.
          </p>
        </div>

        <div className="pt-4 border-t border-white/15 space-y-1.5 text-xs text-slate-300">
          <p className="font-semibold text-amber-300">Akses Masyarakat & Petugas</p>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Masuk dengan Akun Google untuk memulai pengajuan dan pengaduan layanan masyarakat, atau masuk melalui portal khusus petugas lapangan.
          </p>
        </div>
      </div>

      {/* Right Login Action Column */}
      <div className="md:col-span-7 p-7 md:p-9 flex flex-col justify-center space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#0B1F3A]">Selamat Datang</p>
          <h3 className="font-display text-xl font-bold text-[#0B1F3A]">
            Masuk ke Layanan SIPERHUB
          </h3>
          <p className="text-xs text-slate-600">
            Pilih metode masuk sesuai kebutuhan Anda sebagai warga masyarakat atau petugas Dinas Perhubungan.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setUseCustomAccount(false);
              setPickerOpen(true);
            }}
            className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-[#0B1F3A] text-sm font-semibold text-slate-900 inline-flex items-center justify-center gap-3 shadow-sm transition-colors"
          >
            <GoogleLogoIcon />
            <span>Masuk dengan Akun Google</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink-0 mx-3 text-[11px] font-medium text-slate-400">
              atau akses internal
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={onOpenOfficerLogin}
            className="w-full h-11 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#122D52] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#EAB308]" />
            <span>Login Petugas</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Setelah masuk dengan Akun Google, seluruh riwayat pengajuan dan pengaduan Anda tercatat atas nama akun yang dipilih.
        </p>
      </div>

      {/* Google Account Picker Modal */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-picker-title"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <GoogleLogoIcon />
                <div>
                  <h4 id="google-picker-title" className="font-display text-sm font-bold text-slate-900">
                    Pilih akun Google
                  </h4>
                  <p className="text-[11px] text-slate-500">untuk melanjutkan ke SIPERHUB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                aria-label="Tutup pilihan akun"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!useCustomAccount ? (
              <div className="divide-y divide-slate-100">
                {PRESET_GOOGLE_ACCOUNTS.map((acc) => {
                  const initials = acc.name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        onGoogleLogin(acc);
                        setPickerOpen(false);
                      }}
                      className="w-full px-5 py-3.5 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{acc.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{acc.email}</p>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setUseCustomAccount(true)}
                  className="w-full px-5 py-3.5 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors text-[#0B1F3A]"
                >
                  <div className="w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold">Gunakan akun Google lain</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleCustomSubmit} className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Nama Pengguna Akun Google
                  </label>
                  <input
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Contoh: Andi Saputra"
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Alamat Email Google
                  </label>
                  <input
                    type="email"
                    required
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setUseCustomAccount(false)}
                    className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#122D52]"
                  >
                    Lanjutkan
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
