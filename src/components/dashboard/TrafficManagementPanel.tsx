import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Megaphone,
  Plus,
  Trash2,
} from 'lucide-react';
import { TrafficInfoBanner, TrafficInfoCategory } from '../../types/siperhub';
import { siperhubApi } from '../../services/api';

interface TrafficManagementPanelProps {
  token: string;
  trafficInfos: TrafficInfoBanner[];
  onTrafficInfosChanged: (all: TrafficInfoBanner[]) => void;
}

const CATEGORIES: TrafficInfoCategory[] = [
  'Penutupan Jalan',
  'Pengalihan Arus',
  'Buka-Tutup Jalur',
  'Info Layanan KIR',
];

export const TrafficManagementPanel: React.FC<TrafficManagementPanelProps> = ({
  token,
  trafficInfos,
  onTrafficInfosChanged,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TrafficInfoCategory>('Pengalihan Arus');
  const [corridor, setCorridor] = useState('Koridor Jl. Jenderal Sudirman');
  const [effectiveWindow, setEffectiveWindow] = useState('Hari ini · 08:00–17:00 WIB');
  const [summary, setSummary] = useState('');
  const [published, setPublished] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Pengalihan Arus');
    setCorridor('Koridor Jl. Jenderal Sudirman');
    setEffectiveWindow('Hari ini · 08:00–17:00 WIB');
    setSummary('');
    setPublished(true);
  };

  const handleStartEdit = (item: TrafficInfoBanner) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category || 'Pengalihan Arus');
    setCorridor(item.corridor);
    setEffectiveWindow(item.effectiveWindow);
    setSummary(item.summary);
    setPublished(item.published ?? true);
    setError(null);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      if (editingId) {
        const res = await siperhubApi.updateTrafficInfo(token, editingId, {
          title,
          category,
          corridor,
          effectiveWindow,
          summary,
          published,
        });
        onTrafficInfosChanged(res.allTrafficInfos);
        setFeedback('Informasi rekayasa lalu lintas diperbarui dan disiarkan real-time.');
        resetForm();
      } else {
        const res = await siperhubApi.createTrafficInfo(token, {
          title,
          category,
          corridor,
          effectiveWindow,
          summary,
          published,
        });
        onTrafficInfosChanged(res.allTrafficInfos);
        setFeedback(
          published
            ? 'Pengumuman baru dipublikasikan dan langsung tampil di Halaman Utama masyarakat.'
            : 'Draft pengumuman tersimpan.'
        );
        resetForm();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan informasi lalu lintas.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: TrafficInfoBanner) => {
    setError(null);
    setFeedback(null);
    try {
      const nextPublished = !(item.published ?? true);
      const res = await siperhubApi.updateTrafficInfo(token, item.id, {
        published: nextPublished,
      });
      onTrafficInfosChanged(res.allTrafficInfos);
      setFeedback(
        nextPublished
          ? `"${item.title}" dipublikasikan ke Halaman Utama.`
          : `"${item.title}" disembunyikan sebagai draft.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status publikasi.');
    }
  };

  const handleDelete = async (item: TrafficInfoBanner) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await siperhubApi.deleteTrafficInfo(token, item.id);
      onTrafficInfosChanged(res.allTrafficInfos);
      if (editingId === item.id) resetForm();
      setFeedback('Pengumuman rekayasa lalu lintas dihapus.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Authoring Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#0B1F3A]" />
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
              {editingId ? 'Edit Informasi Rekayasa Lalin' : 'Buat Informasi Rekayasa Lalin'}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
            >
              Batal Edit
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Jenis Rekayasa / Pengumuman
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TrafficInfoCategory)}
            className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Judul Pengumuman Lalu Lintas
          </label>
          <input
            type="text"
            required
            placeholder="Contoh: Penutupan Sementara Jl. Suprapto Segmen Timur"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Koridor / Ruas Jalan
            </label>
            <input
              type="text"
              required
              value={corridor}
              onChange={(e) => setCorridor(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Jadwal / Waktu Berlaku
            </label>
            <input
              type="text"
              required
              value={effectiveWindow}
              onChange={(e) => setEffectiveWindow(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1">
            Teks Lengkap Informasi Rekayasa Lalu Lintas
          </label>
          <textarea
            rows={4}
            required
            placeholder="Ketik detail pengalihan arus, rute alternatif, penutupan jalan, atau jadwal buka-tutup jalur..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
          />
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-700">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="w-4 h-4 rounded accent-[#0B1F3A]"
          />
          <span>Publikasikan langsung ke Halaman Utama masyarakat (Real-Time)</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-11 rounded-xl bg-[#EAB308] text-[#0B1F3A] text-xs font-bold hover:bg-amber-400 disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>
            {saving
              ? 'Menyimpan...'
              : editingId
              ? 'Simpan Perubahan & Sinkronkan'
              : 'Publikasikan Rekayasa Lalu Lintas'}
          </span>
        </button>
      </form>

      {/* Published & Draft List */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
              Daftar Informasi Rekayasa Lalu Lintas
            </h3>
            <p className="text-xs text-slate-500">
              Setiap publikasi atau penyuntingan langsung muncul real-time di halaman publik & aplikasi mobile
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {trafficInfos.filter((t) => t.published !== false).length} aktif
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {trafficInfos.map((item) => {
            const isPub = item.published !== false;
            return (
              <div key={item.id} className="p-5 space-y-2 hover:bg-slate-50/70 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-[#0B1F3A]">
                      {item.category || 'Rekayasa Lalin'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isPub ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                      {isPub ? 'Tayang Live' : 'Draft'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.effectiveWindow}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(item)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:border-[#0B1F3A] inline-flex items-center gap-1"
                    >
                      {isPub ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{isPub ? 'Arsipkan' : 'Publikasikan'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0B1F3A] hover:border-[#0B1F3A] inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-red-700 hover:bg-red-50 inline-flex items-center justify-center"
                      aria-label="Hapus pengumuman"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="font-display text-sm font-bold text-slate-900">{item.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
                <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                  <span>{item.corridor}</span>
                  <span>
                    Oleh {item.authorName || 'Petugas Dishub'} · {item.updatedAt || 'Baru saja'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
