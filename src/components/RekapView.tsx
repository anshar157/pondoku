import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  Plus,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Catatan,
  FIELD_LIMITS,
  Kamar,
  Kehadiran,
  PengurusAkses,
  Perizinan,
  PondokTampilan,
  Santri,
} from '../types';
import {
  buildRekapCsv,
  buildWhatsappSummary,
  computeKamarHarianStats,
  computeSantriRekapRows,
  getTodayDateStr,
} from '../utils/pondokLogic';
import { ACCENT_THEMES } from '../utils/themeTokens';
import { BrandingEditorCard } from './BrandingEditorCard';
import { DownloadCenterCard } from './DownloadCenterCard';

interface RekapViewProps {
  isAdmin: boolean;
  isDemoMode: boolean;
  tampilan: PondokTampilan;
  kamarList: Kamar[];
  santriList: Santri[];
  kehadiranList: Kehadiran[];
  catatanList: Catatan[];
  perizinanList: Perizinan[];
  pengurusList: PengurusAkses[];
  onSaveTampilan: (
    next: Omit<PondokTampilan, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  onSaveKamar: (input: {
    nama: string;
    asrama: string;
    kapasitas: number;
    waliKamarNama: string;
  }) => Promise<void>;
  onSavePengurus: (input: {
    email: string;
    nama: string;
    peran: 'admin' | 'pengurus';
    kamarIds: string[];
    aktif: boolean;
    isExisting: boolean;
  }) => Promise<void>;
  onDeletePengurus: (docId: string) => Promise<void>;
  onSeedContoh: () => Promise<void>;
}

export const RekapView: React.FC<RekapViewProps> = ({
  isAdmin,
  isDemoMode,
  tampilan,
  kamarList,
  santriList,
  kehadiranList,
  catatanList,
  perizinanList,
  pengurusList,
  onSaveTampilan,
  onSaveKamar,
  onSavePengurus,
  onDeletePengurus,
  onSeedContoh,
}) => {
  const accent = ACCENT_THEMES[tampilan.warnaAksen] || ACCENT_THEMES.emerald;
  const [tanggal, setTanggal] = useState(getTodayDateStr());
  const [filterKamarId, setFilterKamarId] = useState<string>('semua');
  const [copiedWa, setCopiedWa] = useState(false);

  // Admin: Tambah Kamar
  const [kamarNama, setKamarNama] = useState('');
  const [asrama, setAsrama] = useState('Asrama Putra');
  const [kapasitas, setKapasitas] = useState(20);
  const [waliKamar, setWaliKamar] = useState('');

  // Admin: Tambah Pengurus Google
  const [pengurusEmail, setPengurusEmail] = useState('');
  const [pengurusNama, setPengurusNama] = useState('');
  const [pengurusPeran, setPengurusPeran] = useState<'admin' | 'pengurus'>('pengurus');
  const [pengurusKamarIds, setPengurusKamarIds] = useState<string[]>([]);
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const visibleSantri = useMemo(
    () =>
      filterKamarId === 'semua'
        ? santriList
        : santriList.filter((s) => s.kamarId === filterKamarId),
    [santriList, filterKamarId],
  );

  const rekapRows = useMemo(
    () =>
      computeSantriRekapRows({
        santriList: visibleSantri,
        kehadiranList,
        catatanList,
        perizinanList,
        tanggal,
      }),
    [visibleSantri, kehadiranList, catatanList, perizinanList, tanggal],
  );

  const kamarSummaries = useMemo(() => {
    const rooms =
      filterKamarId === 'semua' ? kamarList : kamarList.filter((k) => k.id === filterKamarId);
    return rooms.map((kamar) => {
      const latest = kehadiranList.find((k) => k.kamarId === kamar.id && k.tanggal === tanggal);
      const stats = computeKamarHarianStats({
        santriList,
        kehadiran: latest,
        perizinanList,
        catatanList,
        kamarId: kamar.id,
        tanggal,
      });
      return { kamar, stats };
    });
  }, [kamarList, filterKamarId, kehadiranList, santriList, perizinanList, catatanList, tanggal]);

  const handleDownloadCsv = () => {
    const csv = buildRekapCsv(rekapRows, tanggal);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-pondok-${tanggal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyWa = async () => {
    const targetKamar =
      filterKamarId === 'semua'
        ? 'Semua Kamar'
        : kamarList.find((k) => k.id === filterKamarId)?.nama || 'Kamar';
    const targetId = filterKamarId === 'semua' ? kamarList[0]?.id || '' : filterKamarId;
    const latestKehadiran = kehadiranList.find(
      (k) => (filterKamarId === 'semua' || k.kamarId === targetId) && k.tanggal === tanggal,
    );
    const stats = computeKamarHarianStats({
      santriList: visibleSantri,
      kehadiran: latestKehadiran,
      perizinanList,
      catatanList,
      kamarId: targetId,
      tanggal,
    });
    const pendingIzin = perizinanList.filter(
      (p) => p.status !== 'kembali' && (filterKamarId === 'semua' || p.kamarId === filterKamarId),
    );
    const todayCatatan = catatanList.filter(
      (c) => c.tanggal === tanggal && (filterKamarId === 'semua' || c.kamarId === filterKamarId),
    );

    const text = buildWhatsappSummary({
      kamarNama: targetKamar,
      tanggal,
      stats,
      pendingIzin,
      recentCatatan: todayCatatan,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      setAdminMsg('Salin otomatis tidak diizinkan browser; gunakan Unduh CSV.');
    }
  };

  const handleAddKamar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kamarNama.trim().length < 2) {
      setAdminMsg('Nama kamar minimal 2 huruf.');
      return;
    }
    setBusy(true);
    setAdminMsg(null);
    try {
      await onSaveKamar({
        nama: kamarNama.trim(),
        asrama: asrama.trim() || 'Asrama Pondok',
        kapasitas,
        waliKamarNama: waliKamar.trim(),
      });
      setKamarNama('');
      setWaliKamar('');
      setAdminMsg('Kamar baru berhasil ditambahkan.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPengurus = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = pengurusEmail.trim().toLowerCase();
    if (!emailClean.includes('@') || pengurusNama.trim().length < 2) {
      setAdminMsg('Isi alamat Gmail dan nama pengurus yang valid.');
      return;
    }
    if (pengurusPeran === 'pengurus' && pengurusKamarIds.length === 0) {
      setAdminMsg('Pilih minimal 1 kamar binaan untuk pengurus kamar.');
      return;
    }
    setBusy(true);
    setAdminMsg(null);
    try {
      await onSavePengurus({
        email: emailClean,
        nama: pengurusNama.trim(),
        peran: pengurusPeran,
        kamarIds:
          pengurusPeran === 'admin' ? kamarList.map((k) => k.id).slice(0, 10) : pengurusKamarIds,
        aktif: true,
        isExisting: pengurusList.some((p) => p.email.toLowerCase() === emailClean),
      });
      setPengurusEmail('');
      setPengurusNama('');
      setPengurusKamarIds([]);
      setAdminMsg(`Akses untuk ${emailClean} berhasil disimpan.`);
    } finally {
      setBusy(false);
    }
  };

  const toggleKamarSelect = (id: string) => {
    setPengurusKamarIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 10),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Rekap &amp; Pengaturan Pondok
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Laporan otomatis harian, ekspor CSV/WhatsApp, identitas logo, dan unduhan HP / Windows
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyWa()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
          >
            {copiedWa ? <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copiedWa ? 'Tersalin!' : 'Salin Laporan WA'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap ${accent.primaryBtn}`}
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <label htmlFor="rekap-tanggal" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            Tanggal Rekap
          </label>
          <input
            id="rekap-tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="rekap-kamar" className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            Filter Kamar
          </label>
          <select
            id="rekap-kamar"
            value={filterKamarId}
            onChange={(e) => setFilterKamarId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="semua">Semua Kamar ({santriList.length} santri)</option>
            {kamarList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ringkasan per Kamar */}
      {kamarSummaries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {kamarSummaries.map(({ kamar, stats }) => (
            <div
              key={kamar.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {kamar.nama}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {stats.totalSantri} santri
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                Hadir {stats.hadirCount} · Izin {stats.izinCount} · Alpa {stats.alpaCount} · Keluar {stats.izinKeluarAktif}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Automatic Summary Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Rekap Otomatis per Santri</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{rekapRows.length} santri</span>
        </div>

        {rekapRows.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
            Belum ada data santri untuk direkap.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 font-semibold">Santri</th>
                  <th className="py-3 px-3 font-semibold">Kamar</th>
                  <th className="py-3 px-3 font-semibold text-right">Hadir</th>
                  <th className="py-3 px-3 font-semibold text-right">Positif</th>
                  <th className="py-3 px-3 font-semibold text-right">Pelanggaran</th>
                  <th className="py-3 px-4 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rekapRows.map((row) => (
                  <tr key={row.santri.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {row.santri.nama}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{row.santri.kamarNama}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {row.persenHadir}%
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                        row.santri.poinPositif > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400 font-normal'
                      }`}
                    >
                      {row.santri.poinPositif > 0 ? `+${row.santri.poinPositif}` : '0'}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                        row.santri.poinPelanggaran > 0
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-slate-400 font-normal'
                      }`}
                    >
                      {row.santri.poinPelanggaran > 0 ? `-${row.santri.poinPelanggaran}` : '0'}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-slate-600 dark:text-slate-300">
                      {row.izinKeluarAktif > 0 ? 'Izin Keluar' : row.santri.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Management Section: Logo & Tema Santri + Kamar & Hak Akses */}
      {isAdmin && (
        <div className="space-y-5">
          <BrandingEditorCard tampilan={tampilan} onSaveTampilan={onSaveTampilan} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Kelola Kamar & Isi Data Contoh */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Kelola Kamar Asrama
                  </h2>
                </div>
                {!isDemoMode && kamarList.length === 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onSeedContoh()}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-950"
                  >
                    Isi Data Contoh Pondok
                  </button>
                )}
              </div>

              {adminMsg && (
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs text-slate-800 dark:text-slate-200">
                  {adminMsg}
                </div>
              )}

              <form onSubmit={(e) => void handleAddKamar(e)} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-kamar-nama" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nama Kamar
                    </label>
                    <input
                      id="admin-kamar-nama"
                      type="text"
                      maxLength={FIELD_LIMITS.kamarNamaMax}
                      value={kamarNama}
                      onChange={(e) => setKamarNama(e.target.value)}
                      placeholder="Contoh: Al-Fatih 1"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-kamar-asrama" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Gedung / Asrama
                    </label>
                    <input
                      id="admin-kamar-asrama"
                      type="text"
                      maxLength={FIELD_LIMITS.kamarNamaMax}
                      value={asrama}
                      onChange={(e) => setAsrama(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-kamar-wali" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nama Wali Kamar
                    </label>
                    <input
                      id="admin-kamar-wali"
                      type="text"
                      maxLength={FIELD_LIMITS.namaMax}
                      value={waliKamar}
                      onChange={(e) => setWaliKamar(e.target.value)}
                      placeholder="Ust. Ahmad"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-kamar-kapasitas" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kapasitas
                    </label>
                    <input
                      id="admin-kamar-kapasitas"
                      type="number"
                      min={1}
                      max={100}
                      value={kapasitas}
                      onChange={(e) => setKapasitas(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Kamar
                </button>
              </form>
            </div>

            {/* Kelola Email Google Pengurus */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Hak Akses Google Pengurus
                </h2>
              </div>

              <form onSubmit={(e) => void handleAddPengurus(e)} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="admin-pengurus-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email Google Pengurus
                    </label>
                    <input
                      id="admin-pengurus-email"
                      type="email"
                      value={pengurusEmail}
                      onChange={(e) => setPengurusEmail(e.target.value)}
                      placeholder="ustadz@gmail.com"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-pengurus-nama" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nama Pengurus
                    </label>
                    <input
                      id="admin-pengurus-nama"
                      type="text"
                      value={pengurusNama}
                      onChange={(e) => setPengurusNama(e.target.value)}
                      placeholder="Ust. Ridwan"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-pengurus-peran" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Peran Akses
                  </label>
                  <select
                    id="admin-pengurus-peran"
                    value={pengurusPeran}
                    onChange={(e) => setPengurusPeran(e.target.value as 'admin' | 'pengurus')}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="pengurus">Pengurus Kamar (Hanya kamar binaan)</option>
                    <option value="admin">Admin / Pengasuh (Semua kamar, logo &amp; pengurus)</option>
                  </select>
                </div>

                {pengurusPeran === 'pengurus' && kamarList.length > 0 && (
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Pilih Kamar Binaan yang Diizinkan:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {kamarList.map((k) => {
                        const checked = pengurusKamarIds.includes(k.id);
                        return (
                          <button
                            key={k.id}
                            type="button"
                            onClick={() => toggleKamarSelect(k.id)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                              checked
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {k.nama}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className={`w-full min-h-[46px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 ${accent.primaryBtn}`}
                >
                  <UserPlus className="w-4 h-4" />
                  Daftarkan / Perbarui Pengurus
                </button>
              </form>

              {pengurusList.length > 0 && (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {pengurusList.map((p) => (
                    <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{p.nama}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {p.email} · {p.peran === 'admin' ? 'Admin' : `${p.kamarIds.length} kamar`}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Hapus akses ${p.email}`}
                        onClick={() => void onDeletePengurus(p.id)}
                        className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pusat Unduhan & Instalasi Android APK / Windows Desktop */}
      <DownloadCenterCard />
    </div>
  );
};
