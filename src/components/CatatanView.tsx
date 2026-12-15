import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  DoorOpen,
  Edit2,
  HeartPulse,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  Catatan,
  FIELD_LIMITS,
  JenisCatatan,
  Kamar,
  Perizinan,
  Santri,
  WarnaAksen,
} from '../types';
import {
  formatTanggalDisplay,
  formatTimeHHmm,
  getTodayDateStr,
  validateCatatanInput,
  validatePerizinanInput,
} from '../utils/pondokLogic';
import { ACCENT_THEMES } from '../utils/themeTokens';

interface CatatanViewProps {
  kamarList: Kamar[];
  santriList: Santri[];
  catatanList: Catatan[];
  perizinanList: Perizinan[];
  warnaAksen?: WarnaAksen;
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
  onMarkKembali: (izin: Perizinan, waktuKembali: string) => Promise<void>;
  onUpdatePerizinan: (input: {
    izin: Perizinan;
    keperluan: string;
    penjemput: string;
    waktuKeluar: string;
    estimasiKembali: string;
    status: Perizinan['status'];
    waktuKembali: string;
  }) => Promise<void>;
  onDeletePerizinan: (izin: Perizinan) => Promise<void>;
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
  onUpdateCatatan: (input: {
    oldCatatan: Catatan;
    jenis: JenisCatatan;
    judul: string;
    deskripsi: string;
    poin: number;
    tanggal: string;
  }) => Promise<void>;
  onDeleteCatatan: (catatan: Catatan) => Promise<void>;
}

type CatatanTab = 'izin' | 'poin' | 'kamar';

export const CatatanView: React.FC<CatatanViewProps> = ({
  kamarList,
  santriList,
  catatanList,
  perizinanList,
  warnaAksen = 'emerald',
  onAddPerizinan,
  onMarkKembali,
  onUpdatePerizinan,
  onDeletePerizinan,
  onAddCatatan,
  onUpdateCatatan,
  onDeleteCatatan,
}) => {
  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;
  const [tab, setTab] = useState<CatatanTab>('izin');
  const [showIzinModal, setShowIzinModal] = useState(false);
  const [showKamarNoteModal, setShowKamarNoteModal] = useState(false);

  const [izinSantriId, setIzinSantriId] = useState(santriList[0]?.id || '');
  const [keperluan, setKeperluan] = useState('');
  const [penjemput, setPenjemput] = useState('');
  const [estimasi, setEstimasi] = useState('17:00');

  const [noteKamarId, setNoteKamarId] = useState(kamarList[0]?.id || '');
  const [noteJenis, setNoteJenis] = useState<'kamar' | 'kesehatan'>('kamar');
  const [noteJudul, setNoteJudul] = useState('');
  const [noteDesk, setNoteDesk] = useState('');

  // Edit Catatan State
  const [editingCatatan, setEditingCatatan] = useState<Catatan | null>(null);
  const [editCatJenis, setEditCatJenis] = useState<JenisCatatan>('positif');
  const [editCatJudul, setEditCatJudul] = useState('');
  const [editCatPoin, setEditCatPoin] = useState(5);
  const [editCatDesk, setEditCatDesk] = useState('');
  const [editCatTanggal, setEditCatTanggal] = useState('');

  // Edit Perizinan State
  const [editingIzin, setEditingIzin] = useState<Perizinan | null>(null);
  const [editIzinKeperluan, setEditIzinKeperluan] = useState('');
  const [editIzinPenjemput, setEditIzinPenjemput] = useState('');
  const [editIzinKeluar, setEditIzinKeluar] = useState('');
  const [editIzinEstimasi, setEditIzinEstimasi] = useState('');
  const [editIzinStatus, setEditIzinStatus] = useState<Perizinan['status']>('keluar');
  const [editIzinKembali, setEditIzinKembali] = useState('');

  // Inline 2-tap delete confirmation key ("izin_<id>" or "cat_<id>")
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeIzin = useMemo(
    () => perizinanList.filter((p) => p.status !== 'kembali'),
    [perizinanList],
  );
  const historyIzin = useMemo(
    () => perizinanList.filter((p) => p.status === 'kembali'),
    [perizinanList],
  );

  const poinCatatan = useMemo(
    () => catatanList.filter((c) => c.jenis === 'positif' || c.jenis === 'pelanggaran'),
    [catatanList],
  );
  const kamarKesehatanCatatan = useMemo(
    () => catatanList.filter((c) => c.jenis === 'kesehatan' || c.jenis === 'kamar'),
    [catatanList],
  );

  const handleCreateIzin = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSantri = santriList.find((s) => s.id === izinSantriId);
    const err = validatePerizinanInput({
      santriId: izinSantriId,
      keperluan,
      penjemput,
    });
    if (err || !targetSantri) {
      setErrorMsg(err || 'Pilih santri terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddPerizinan({
        santriId: targetSantri.id,
        santriNama: targetSantri.nama,
        kamarId: targetSantri.kamarId,
        kamarNama: targetSantri.kamarNama,
        keperluan: keperluan.trim(),
        penjemput: penjemput.trim() || 'Wali / Mandiri',
        waktuKeluar: `${getTodayDateStr()} ${formatTimeHHmm()}`,
        estimasiKembali: estimasi.trim() || '-',
      });
      setKeperluan('');
      setPenjemput('');
      setShowIzinModal(false);
    } catch (errIzin) {
      setErrorMsg(errIzin instanceof Error ? errIzin.message : 'Gagal mencatat izin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateKamarNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCatatanInput({ judul: noteJudul, deskripsi: noteDesk, poin: 0 });
    const targetKamar = kamarList.find((k) => k.id === noteKamarId);
    if (err || !targetKamar) {
      setErrorMsg(err || 'Pilih kamar terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onAddCatatan({
        santriId: '',
        santriNama: '',
        kamarId: targetKamar.id,
        kamarNama: targetKamar.nama,
        jenis: noteJenis,
        judul: noteJudul.trim(),
        deskripsi: noteDesk.trim(),
        poin: 0,
        tanggal: getTodayDateStr(),
      });
      setNoteJudul('');
      setNoteDesk('');
      setShowKamarNoteModal(false);
    } catch (errNote) {
      setErrorMsg(errNote instanceof Error ? errNote.message : 'Gagal menyimpan catatan kamar.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditCatatan = (c: Catatan) => {
    setErrorMsg(null);
    setConfirmDeleteKey(null);
    setEditingCatatan(c);
    setEditCatJenis(c.jenis);
    setEditCatJudul(c.judul);
    setEditCatPoin(Math.max(0, c.poin));
    setEditCatDesk(c.deskripsi);
    setEditCatTanggal(c.tanggal);
  };

  const handleSaveEditCatatan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatatan) return;
    const finalPoin =
      editCatJenis === 'kesehatan' || editCatJenis === 'kamar' ? 0 : Math.max(0, editCatPoin);
    const err = validateCatatanInput({
      judul: editCatJudul,
      deskripsi: editCatDesk,
      poin: finalPoin,
    });
    if (err) {
      setErrorMsg(err);
      return;
    }
    if (!FIELD_LIMITS.datePattern.test(editCatTanggal)) {
      setErrorMsg('Format tanggal tidak valid.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onUpdateCatatan({
        oldCatatan: editingCatatan,
        jenis: editCatJenis,
        judul: editCatJudul.trim(),
        deskripsi: editCatDesk.trim(),
        poin: finalPoin,
        tanggal: editCatTanggal,
      });
      setEditingCatatan(null);
    } catch (errEdit) {
      setErrorMsg(errEdit instanceof Error ? errEdit.message : 'Gagal memperbarui catatan.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditIzin = (izin: Perizinan) => {
    setErrorMsg(null);
    setConfirmDeleteKey(null);
    setEditingIzin(izin);
    setEditIzinKeperluan(izin.keperluan);
    setEditIzinPenjemput(izin.penjemput);
    setEditIzinKeluar(izin.waktuKeluar);
    setEditIzinEstimasi(izin.estimasiKembali);
    setEditIzinStatus(izin.status);
    setEditIzinKembali(izin.waktuKembali || `${getTodayDateStr()} ${formatTimeHHmm()}`);
  };

  const handleSaveEditIzin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIzin) return;
    const err = validatePerizinanInput({
      santriId: editingIzin.santriId,
      keperluan: editIzinKeperluan,
      penjemput: editIzinPenjemput,
    });
    if (err) {
      setErrorMsg(err);
      return;
    }
    if (editIzinKeluar.trim().length === 0) {
      setErrorMsg('Waktu keluar wajib diisi.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onUpdatePerizinan({
        izin: editingIzin,
        keperluan: editIzinKeperluan.trim(),
        penjemput: editIzinPenjemput.trim() || 'Wali / Mandiri',
        waktuKeluar: editIzinKeluar.trim(),
        estimasiKembali: editIzinEstimasi.trim() || '-',
        status: editIzinStatus,
        waktuKembali: editIzinStatus === 'kembali' ? editIzinKembali.trim() : '',
      });
      setEditingIzin(null);
    } catch (errEdit) {
      setErrorMsg(errEdit instanceof Error ? errEdit.message : 'Gagal memperbarui izin.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderInlineConfirmDelete = (key: string, onConfirm: () => Promise<void>) => {
    if (confirmDeleteKey === key) {
      return (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmDeleteKey(null)}
            className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                await onConfirm();
                setConfirmDeleteKey(null);
              } finally {
                setSubmitting(false);
              }
            }}
            className="min-h-[36px] px-2.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800"
          >
            Hapus
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        aria-label="Hapus catatan"
        onClick={() => setConfirmDeleteKey(key)}
        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Catatan &amp; Perizinan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau, ubah, atau hapus catatan izin keluar, poin disiplin, dan kondisi kamar
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={santriList.length === 0}
            onClick={() => {
              setErrorMsg(null);
              setIzinSantriId(santriList[0]?.id || '');
              setShowIzinModal(true);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Izin Keluar
          </button>
          <button
            type="button"
            disabled={kamarList.length === 0}
            onClick={() => {
              setErrorMsg(null);
              setNoteKamarId(kamarList[0]?.id || '');
              setShowKamarNoteModal(true);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Catatan Kamar
          </button>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div
        className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl max-w-xl"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'izin'}
          onClick={() => setTab('izin')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'izin'
              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Izin ({activeIzin.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'poin'}
          onClick={() => setTab('poin')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'poin'
              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Poin ({poinCatatan.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'kamar'}
          onClick={() => setTab('kamar')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            tab === 'kamar'
              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Kesehatan &amp; Kamar ({kamarKesehatanCatatan.length})
        </button>
      </div>

      {tab === 'izin' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Sedang Keluar Pondok</h2>
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                {activeIzin.length} santri di luar
              </span>
            </div>

            {activeIzin.length === 0 ? (
              <p className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                Semua santri saat ini berada di dalam pondok.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="izin-aktif-list">
                {activeIzin.map((izin) => (
                  <li
                    key={izin.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <DoorOpen className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {izin.santriNama}
                        </span>
                        {izin.status === 'terlambat' && (
                          <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 shrink-0">
                            · Terlambat
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{izin.keperluan}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {izin.kamarNama} · Penjemput: {izin.penjemput || '-'} · Keluar {izin.waktuKeluar} · Est. kembali {izin.estimasiKembali} · Oleh {izin.dicatatOlehNama}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Ubah izin ${izin.santriNama}`}
                        onClick={() => openEditIzin(izin)}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {renderInlineConfirmDelete(`izin_${izin.id}`, () => onDeletePerizinan(izin))}
                      <button
                        type="button"
                        aria-label={`Tandai kembali ${izin.santriNama}`}
                        onClick={() => void onMarkKembali(izin, `${getTodayDateStr()} ${formatTimeHHmm()}`)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${accent.primaryBtn}`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Tandai Kembali
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {historyIzin.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Riwayat Sudah Kembali</h2>
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {historyIzin.slice(0, 20).map((izin) => (
                  <li key={izin.id} className="p-4 sm:px-5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {izin.santriNama}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {izin.keperluan} · Kembali {izin.waktuKembali} · Diterima {izin.dikembalikanOlehNama || izin.dicatatOlehNama}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mr-1 hidden sm:inline">
                        Sudah Kembali
                      </span>
                      <button
                        type="button"
                        aria-label={`Ubah riwayat izin ${izin.santriNama}`}
                        onClick={() => openEditIzin(izin)}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {renderInlineConfirmDelete(`izin_${izin.id}`, () => onDeletePerizinan(izin))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === 'poin' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {poinCatatan.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              Belum ada catatan pelanggaran atau prestasi. Ketuk nama santri di menu Santri untuk mencatat.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="catatan-poin-list">
              {poinCatatan.map((c) => (
                <li key={c.id} className="p-4 sm:px-5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        c.jenis === 'positif'
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {c.jenis === 'positif' ? <Award className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {c.santriNama} — {c.judul}
                      </p>
                      {c.deskripsi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{c.deskripsi}</p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {formatTanggalDisplay(c.tanggal)} · {c.kamarNama} · Dicatat {c.dicatatOlehNama}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono tabular-nums mr-1 ${
                        c.jenis === 'positif'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {c.jenis === 'positif' ? `+${c.poin}` : `-${c.poin}`}
                    </span>
                    <button
                      type="button"
                      aria-label={`Ubah catatan ${c.judul}`}
                      onClick={() => openEditCatatan(c)}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {renderInlineConfirmDelete(`cat_${c.id}`, () => onDeleteCatatan(c))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'kamar' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {kamarKesehatanCatatan.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              Belum ada catatan kesehatan ringan atau kondisi kamar.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="catatan-kamar-list">
              {kamarKesehatanCatatan.map((c) => (
                <li key={c.id} className="p-4 sm:px-5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                      <HeartPulse className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {c.santriNama ? `${c.santriNama} (${c.kamarNama})` : c.kamarNama} — {c.judul}
                      </p>
                      {c.deskripsi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{c.deskripsi}</p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {formatTanggalDisplay(c.tanggal)} ·{' '}
                        {c.jenis === 'kesehatan' ? 'Kesehatan Ringan' : 'Kondisi Kamar'} · Dicatat {c.dicatatOlehNama}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Ubah catatan ${c.judul}`}
                      onClick={() => openEditCatatan(c)}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {renderInlineConfirmDelete(`cat_${c.id}`, () => onDeleteCatatan(c))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Modal Tambah Izin Keluar */}
      {showIzinModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Catat Izin Keluar"
        >
          <form
            onSubmit={(e) => void handleCreateIzin(e)}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Catat Izin Keluar Santri</h2>
              <button
                type="button"
                onClick={() => setShowIzinModal(false)}
                aria-label="Tutup form izin keluar"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}
            <div>
              <label htmlFor="modal-izin-santri" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pilih Santri
              </label>
              <select
                id="modal-izin-santri"
                value={izinSantriId}
                onChange={(e) => setIzinSantriId(e.target.value)}
                className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {santriList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.kamarNama})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="modal-izin-keperluan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keperluan
              </label>
              <input
                id="modal-izin-keperluan"
                type="text"
                required
                maxLength={FIELD_LIMITS.keperluanMax}
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                placeholder="Contoh: Berobat ke klinik"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="modal-izin-penjemput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Penjemput
                </label>
                <input
                  id="modal-izin-penjemput"
                  type="text"
                  maxLength={FIELD_LIMITS.penjemputMax}
                  value={penjemput}
                  onChange={(e) => setPenjemput(e.target.value)}
                  placeholder="Nama wali"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="modal-izin-estimasi" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Estimasi Kembali
                </label>
                <input
                  id="modal-izin-estimasi"
                  type="text"
                  maxLength={FIELD_LIMITS.waktuMax}
                  value={estimasi}
                  onChange={(e) => setEstimasi(e.target.value)}
                  placeholder="17:00"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Izin Keluar'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Tambah Catatan Kamar / Kesehatan */}
      {showKamarNoteModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Catat Kondisi Kamar"
        >
          <form
            onSubmit={(e) => void handleCreateKamarNote(e)}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Catatan Kamar / Kesehatan
              </h2>
              <button
                type="button"
                onClick={() => setShowKamarNoteModal(false)}
                aria-label="Tutup form catatan kamar"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="note-kamar" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kamar
                </label>
                <select
                  id="note-kamar"
                  value={noteKamarId}
                  onChange={(e) => setNoteKamarId(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {kamarList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="note-jenis" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis
                </label>
                <select
                  id="note-jenis"
                  value={noteJenis}
                  onChange={(e) => setNoteJenis(e.target.value as 'kamar' | 'kesehatan')}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="kamar">Kondisi Kamar</option>
                  <option value="kesehatan">Kesehatan Ringan</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="note-judul" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Judul Ringkas
              </label>
              <input
                id="note-judul"
                type="text"
                required
                maxLength={FIELD_LIMITS.judulMax}
                value={noteJudul}
                onChange={(e) => setNoteJudul(e.target.value)}
                placeholder="Contoh: Lampu kamar mandi perlu diganti"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="note-desk" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keterangan
              </label>
              <textarea
                id="note-desk"
                rows={2}
                maxLength={FIELD_LIMITS.deskripsiMax}
                value={noteDesk}
                onChange={(e) => setNoteDesk(e.target.value)}
                placeholder="Detail tindak lanjut..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[48px] rounded-xl text-sm font-semibold disabled:opacity-60 ${accent.primaryBtn}`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Ubah Catatan */}
      {editingCatatan && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Ubah Catatan"
        >
          <form
            onSubmit={(e) => void handleSaveEditCatatan(e)}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Ubah Catatan</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {editingCatatan.santriNama || editingCatatan.kamarNama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCatatan(null)}
                aria-label="Tutup form ubah catatan"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-cat-jenis" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Jenis Catatan
                </label>
                <select
                  id="edit-cat-jenis"
                  value={editCatJenis}
                  onChange={(e) => setEditCatJenis(e.target.value as JenisCatatan)}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {editingCatatan.santriId ? (
                    <>
                      <option value="positif">Poin Positif</option>
                      <option value="pelanggaran">Pelanggaran</option>
                      <option value="kesehatan">Kesehatan Ringan</option>
                    </>
                  ) : (
                    <>
                      <option value="kamar">Kondisi Kamar</option>
                      <option value="kesehatan">Kesehatan Ringan</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="edit-cat-tanggal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal
                </label>
                <input
                  id="edit-cat-tanggal"
                  type="date"
                  value={editCatTanggal}
                  onChange={(e) => setEditCatTanggal(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="edit-cat-judul" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Judul Catatan
              </label>
              <input
                id="edit-cat-judul"
                type="text"
                required
                maxLength={FIELD_LIMITS.judulMax}
                value={editCatJudul}
                onChange={(e) => setEditCatJudul(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            {(editCatJenis === 'positif' || editCatJenis === 'pelanggaran') && (
              <div>
                <label htmlFor="edit-cat-poin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bobot Poin
                </label>
                <input
                  id="edit-cat-poin"
                  type="number"
                  min={0}
                  max={100}
                  value={editCatPoin}
                  onChange={(e) => setEditCatPoin(Number(e.target.value))}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            )}
            <div>
              <label htmlFor="edit-cat-desk" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keterangan
              </label>
              <textarea
                id="edit-cat-desk"
                rows={2}
                maxLength={FIELD_LIMITS.deskripsiMax}
                value={editCatDesk}
                onChange={(e) => setEditCatDesk(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[48px] rounded-xl text-sm font-semibold disabled:opacity-60 ${accent.primaryBtn}`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan Catatan'}
            </button>
          </form>
        </div>
      )}

      {/* Modal Ubah Perizinan */}
      {editingIzin && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Ubah Perizinan"
        >
          <form
            onSubmit={(e) => void handleSaveEditIzin(e)}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Ubah Data Perizinan</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {editingIzin.santriNama} ({editingIzin.kamarNama})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingIzin(null)}
                aria-label="Tutup form ubah izin"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}
            <div>
              <label htmlFor="edit-izin-keperluan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Keperluan
              </label>
              <input
                id="edit-izin-keperluan"
                type="text"
                required
                maxLength={FIELD_LIMITS.keperluanMax}
                value={editIzinKeperluan}
                onChange={(e) => setEditIzinKeperluan(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-izin-penjemput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Penjemput
                </label>
                <input
                  id="edit-izin-penjemput"
                  type="text"
                  maxLength={FIELD_LIMITS.penjemputMax}
                  value={editIzinPenjemput}
                  onChange={(e) => setEditIzinPenjemput(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="edit-izin-status" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status Izin
                </label>
                <select
                  id="edit-izin-status"
                  value={editIzinStatus}
                  onChange={(e) => setEditIzinStatus(e.target.value as Perizinan['status'])}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="keluar">Sedang Keluar</option>
                  <option value="terlambat">Terlambat Kembali</option>
                  <option value="kembali">Sudah Kembali</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="edit-izin-keluar" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Waktu Keluar
                </label>
                <input
                  id="edit-izin-keluar"
                  type="text"
                  maxLength={FIELD_LIMITS.waktuMax}
                  value={editIzinKeluar}
                  onChange={(e) => setEditIzinKeluar(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="edit-izin-estimasi" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Estimasi Kembali
                </label>
                <input
                  id="edit-izin-estimasi"
                  type="text"
                  maxLength={FIELD_LIMITS.waktuMax}
                  value={editIzinEstimasi}
                  onChange={(e) => setEditIzinEstimasi(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            {editIzinStatus === 'kembali' && (
              <div>
                <label htmlFor="edit-izin-kembali" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Waktu Kembali
                </label>
                <input
                  id="edit-izin-kembali"
                  type="text"
                  maxLength={FIELD_LIMITS.waktuMax}
                  value={editIzinKembali}
                  onChange={(e) => setEditIzinKembali(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[48px] rounded-xl text-sm font-semibold disabled:opacity-60 ${accent.primaryBtn}`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan Izin'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
