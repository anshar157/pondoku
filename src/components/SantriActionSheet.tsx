import React, { useState } from 'react';
import { Award, AlertCircle, HeartPulse, DoorOpen, X, Check, Trash2 } from 'lucide-react';
import { FIELD_LIMITS, JenisCatatan, Kamar, Santri, WarnaAksen } from '../types';
import {
  formatTimeHHmm,
  getTodayDateStr,
  validateCatatanInput,
  validatePerizinanInput,
} from '../utils/pondokLogic';
import { ACCENT_THEMES } from '../utils/themeTokens';

type SheetMode = 'menu' | 'positif' | 'pelanggaran' | 'kesehatan' | 'izin' | 'edit';

interface SantriActionSheetProps {
  santri: Santri;
  kamarList: Kamar[];
  isAdmin: boolean;
  warnaAksen?: WarnaAksen;
  onClose: () => void;
  onAddCatatan: (input: {
    santriId: string;
    santriNama: string;
    kamarId: string;
    kamarNama: string;
    jenis: JenisCatatan;
    judul: string;
    deskripsi: string;
    poin: number;
    tanggal: string;
  }) => Promise<void>;
  onAddPerizinan: (input: {
    santriId: string;
    santriNama: string;
    kamarId: string;
    kamarNama: string;
    keperluan: string;
    penjemput: string;
    waktuKeluar: string;
    estimasiKembali: string;
  }) => Promise<void>;
  onUpdateSantri: (input: {
    id: string;
    nama: string;
    nis: string;
    kamarId: string;
    kamarNama: string;
    asalKota: string;
    status: Santri['status'];
    catatanRingkas: string;
  }) => Promise<void>;
  onDeleteSantri: (santri: Santri) => Promise<void>;
}

const PRESET_POSITIF = [
  { judul: 'Piketan Kamar Bersih', poin: 5 },
  { judul: 'Setor Hafalan Tepat Waktu', poin: 10 },
  { judul: 'Shalat Berjamaah Awal Waktu', poin: 5 },
  { judul: 'Membantu Teman / Pengurus', poin: 5 },
];

const PRESET_PELANGGARAN = [
  { judul: 'Terlambat Shalat Berjamaah', poin: 5 },
  { judul: 'Kamar / Lemari Tidak Rapi', poin: 5 },
  { judul: 'Tidak Ikut Kajian Kitab', poin: 10 },
  { judul: 'Keluar Asrama Tanpa Izin', poin: 20 },
];

const PRESET_KESEHATAN = [
  { judul: 'Demam / Masuk Angin Ringan', poin: 0 },
  { judul: 'Pusing / Istirahat di Kamar', poin: 0 },
  { judul: 'Luka Ringan / Perawatan P3K', poin: 0 },
];

export const SantriActionSheet: React.FC<SantriActionSheetProps> = ({
  santri,
  kamarList,
  isAdmin,
  warnaAksen = 'emerald',
  onClose,
  onAddCatatan,
  onAddPerizinan,
  onUpdateSantri,
  onDeleteSantri,
}) => {
  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;
  const [mode, setMode] = useState<SheetMode>('menu');
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [poin, setPoin] = useState(5);
  const [keperluan, setKeperluan] = useState('');
  const [penjemput, setPenjemput] = useState('');
  const [estimasiKembali, setEstimasiKembali] = useState('17:00');
  const [editNama, setEditNama] = useState(santri.nama);
  const [editNis, setEditNis] = useState(santri.nis);
  const [editAsal, setEditAsal] = useState(santri.asalKota);
  const [editKamarId, setEditKamarId] = useState(santri.kamarId);
  const [editStatus, setEditStatus] = useState<Santri['status']>(santri.status);
  const [editCatatan, setEditCatatan] = useState(santri.catatanRingkas);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openMode = (nextMode: SheetMode) => {
    setErrorMsg(null);
    setConfirmDelete(false);
    setJudul('');
    setDeskripsi('');
    setPoin(nextMode === 'kesehatan' ? 0 : 5);
    setMode(nextMode);
  };

  const handleSaveCatatan = async (jenis: JenisCatatan) => {
    const err = validateCatatanInput({ judul, deskripsi, poin });
    if (err) {
      setErrorMsg(err);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddCatatan({
        santriId: santri.id,
        santriNama: santri.nama,
        kamarId: santri.kamarId,
        kamarNama: santri.kamarNama,
        jenis,
        judul: judul.trim(),
        deskripsi: deskripsi.trim(),
        poin: jenis === 'kesehatan' ? 0 : poin,
        tanggal: getTodayDateStr(),
      });
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal menyimpan catatan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveIzin = async () => {
    const err = validatePerizinanInput({
      santriId: santri.id,
      keperluan,
      penjemput,
    });
    if (err) {
      setErrorMsg(err);
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddPerizinan({
        santriId: santri.id,
        santriNama: santri.nama,
        kamarId: santri.kamarId,
        kamarNama: santri.kamarNama,
        keperluan: keperluan.trim(),
        penjemput: penjemput.trim() || 'Wali / Mandiri',
        waktuKeluar: `${getTodayDateStr()} ${formatTimeHHmm()}`,
        estimasiKembali: estimasiKembali.trim() || '-',
      });
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal mencatat izin keluar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async () => {
    if (editNama.trim().length < 2) {
      setErrorMsg('Nama santri minimal 2 huruf.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const targetKamar = kamarList.find((k) => k.id === editKamarId);
      await onUpdateSantri({
        id: santri.id,
        nama: editNama.trim(),
        nis: editNis.trim(),
        kamarId: isAdmin ? editKamarId : santri.kamarId,
        kamarNama: isAdmin && targetKamar ? targetKamar.nama : santri.kamarNama,
        asalKota: editAsal.trim(),
        status: editStatus,
        catatanRingkas: editCatatan.trim(),
      });
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal memperbarui data santri.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onDeleteSantri(santri);
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Gagal menghapus data santri.');
    } finally {
      setSubmitting(false);
    }
  };

  const presets =
    mode === 'positif'
      ? PRESET_POSITIF
      : mode === 'pelanggaran'
        ? PRESET_PELANGGARAN
        : mode === 'kesehatan'
          ? PRESET_KESEHATAN
          : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Aksi untuk ${santri.nama}`}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">{santri.nama}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {santri.kamarNama} · NIS {santri.nis || '-'} · +{santri.poinPositif} Positif /{' '}
              {santri.poinPelanggaran > 0 ? `-${santri.poinPelanggaran}` : '0'} Pelanggaran
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup lembar aksi santri"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {mode === 'menu' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => openMode('positif')}
                  className="min-h-[76px] p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 text-left transition-colors"
                >
                  <Award className="w-5 h-5 text-emerald-700 dark:text-emerald-400 mb-1.5" />
                  <span className="block text-sm font-bold text-emerald-950 dark:text-emerald-100">Poin Positif</span>
                  <span className="block text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    Prestasi &amp; hafalan
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openMode('pelanggaran')}
                  className="min-h-[76px] p-4 rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-50 dark:hover:bg-rose-950/70 text-left transition-colors"
                >
                  <AlertCircle className="w-5 h-5 text-rose-700 dark:text-rose-400 mb-1.5" />
                  <span className="block text-sm font-bold text-rose-950 dark:text-rose-100">Pelanggaran</span>
                  <span className="block text-xs text-rose-800/80 dark:text-rose-300/80 mt-0.5">
                    Disiplin &amp; poin
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openMode('izin')}
                  className="min-h-[76px] p-4 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-50 dark:hover:bg-amber-950/70 text-left transition-colors"
                >
                  <DoorOpen className="w-5 h-5 text-amber-700 dark:text-amber-400 mb-1.5" />
                  <span className="block text-sm font-bold text-amber-950 dark:text-amber-100">Izin Keluar</span>
                  <span className="block text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                    Catat keluar pondok
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openMode('kesehatan')}
                  className="min-h-[76px] p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                >
                  <HeartPulse className="w-5 h-5 text-slate-700 dark:text-slate-300 mb-1.5" />
                  <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">Kesehatan</span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Sakit ringan / UKS
                  </span>
                </button>
              </div>

              {santri.catatanRingkas && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 text-sm text-slate-700 dark:text-slate-200">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                    Catatan Wali Kamar
                  </span>
                  {santri.catatanRingkas}
                </div>
              )}

              <button
                type="button"
                onClick={() => openMode('edit')}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Ubah atau Hapus Data Santri
              </button>
            </div>
          )}

          {(mode === 'positif' || mode === 'pelanggaran' || mode === 'kesehatan') && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Pilih Cepat (Sekali Ketuk)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {presets.map((item) => (
                    <button
                      key={item.judul}
                      type="button"
                      onClick={() => {
                        setJudul(item.judul);
                        setPoin(item.poin);
                      }}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-medium transition-colors flex items-center justify-between gap-2 ${
                        judul === item.judul
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{item.judul}</span>
                      {item.poin > 0 && (
                        <span className="tabular-nums font-mono shrink-0">
                          {mode === 'positif' ? `+${item.poin}` : `-${item.poin}`}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="catatan-judul" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Catatan
                </label>
                <input
                  id="catatan-judul"
                  type="text"
                  maxLength={FIELD_LIMITS.judulMax}
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Terlambat shalat berjamaah"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {mode !== 'kesehatan' && (
                <div>
                  <label htmlFor="catatan-poin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bobot Poin
                  </label>
                  <div className="flex items-center gap-2">
                    {[5, 10, 15, 20].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPoin(val)}
                        className={`min-h-[44px] flex-1 rounded-xl border text-sm font-semibold tabular-nums ${
                          poin === val
                            ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-700'
                            : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                    <input
                      id="catatan-poin"
                      type="number"
                      min={0}
                      max={100}
                      value={poin}
                      onChange={(e) => setPoin(Number(e.target.value))}
                      className="w-20 min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 text-center tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="catatan-desk" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan Tambahan (Opsional)
                </label>
                <textarea
                  id="catatan-desk"
                  rows={2}
                  maxLength={FIELD_LIMITS.deskripsiMax}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Detail singkat atau tindak lanjut..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('menu')}
                  className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveCatatan(mode)}
                  className={`flex-1 min-h-[48px] px-4 rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 ${accent.primaryBtn}`}
                >
                  <Check className="w-4 h-4" />
                  {submitting ? 'Menyimpan...' : 'Simpan Catatan'}
                </button>
              </div>
            </div>
          )}

          {mode === 'izin' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="izin-keperluan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keperluan Keluar Pondok
                </label>
                <input
                  id="izin-keperluan"
                  type="text"
                  maxLength={FIELD_LIMITS.keperluanMax}
                  value={keperluan}
                  onChange={(e) => setKeperluan(e.target.value)}
                  placeholder="Contoh: Periksa ke klinik / keperluan keluarga"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="izin-penjemput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Penjemput / Wali
                  </label>
                  <input
                    id="izin-penjemput"
                    type="text"
                    maxLength={FIELD_LIMITS.penjemputMax}
                    value={penjemput}
                    onChange={(e) => setPenjemput(e.target.value)}
                    placeholder="Contoh: Ayah Kandung"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="izin-estimasi" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimasi Kembali
                  </label>
                  <input
                    id="izin-estimasi"
                    type="text"
                    maxLength={FIELD_LIMITS.waktuMax}
                    value={estimasiKembali}
                    onChange={(e) => setEstimasiKembali(e.target.value)}
                    placeholder="Contoh: 17:00 atau Besok pagi"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('menu')}
                  className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveIzin()}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <DoorOpen className="w-4 h-4" />
                  {submitting ? 'Mencatat...' : 'Catat Izin Keluar'}
                </button>
              </div>
            </div>
          )}

          {mode === 'edit' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="edit-santri-nama" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="edit-santri-nama"
                  type="text"
                  maxLength={FIELD_LIMITS.namaMax}
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-santri-nis" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIS / Induk
                  </label>
                  <input
                    id="edit-santri-nis"
                    type="text"
                    maxLength={FIELD_LIMITS.nisMax}
                    value={editNis}
                    onChange={(e) => setEditNis(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="edit-santri-asal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Asal Daerah
                  </label>
                  <input
                    id="edit-santri-asal"
                    type="text"
                    maxLength={FIELD_LIMITS.asalKotaMax}
                    value={editAsal}
                    onChange={(e) => setEditAsal(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-santri-status" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Santri
                  </label>
                  <select
                    id="edit-santri-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Santri['status'])}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="aktif">Aktif di Pondok</option>
                    <option value="sakit">Sakit / Istirahat</option>
                    <option value="pulang">Izin Pulang</option>
                    <option value="lulus">Boyong / Lulus</option>
                  </select>
                </div>
                {isAdmin && (
                  <div>
                    <label htmlFor="edit-santri-kamar" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Pindah Kamar
                    </label>
                    <select
                      id="edit-santri-kamar"
                      value={editKamarId}
                      onChange={(e) => setEditKamarId(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {kamarList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="edit-santri-catatan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Ringkas Santri
                </label>
                <textarea
                  id="edit-santri-catatan"
                  rows={2}
                  maxLength={FIELD_LIMITS.catatanRingkasMax}
                  value={editCatatan}
                  onChange={(e) => setEditCatatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('menu')}
                  className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSaveEdit()}
                  className={`flex-1 min-h-[48px] px-4 rounded-xl text-sm font-semibold disabled:opacity-60 ${accent.primaryBtn}`}
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>

              {/* Inline 2-step delete confirmation */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                {!confirmDelete ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmDelete(true)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Hapus Santri dari Kamar
                  </button>
                ) : (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-3 space-y-2.5">
                    <p className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                      Yakin menghapus data santri {santri.nama}? Tindakan ini tidak bisa dibatalkan.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleDelete()}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-60"
                      >
                        {submitting ? 'Menghapus...' : 'Ya, Hapus Santri'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
