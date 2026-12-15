import React, { useMemo, useState } from 'react';
import { Check, CheckCheck, Clock, ShieldAlert, UserCheck, Users } from 'lucide-react';
import {
  Catatan,
  Kamar,
  Kehadiran,
  Perizinan,
  Santri,
  SESI_LIST,
  SesiKehadiran,
  StatusHadirSantri,
  WarnaAksen,
} from '../types';
import {
  buildKehadiranDocId,
  computeKamarHarianStats,
  formatTanggalDisplay,
  getSantriStatusInKehadiran,
  getTodayDateStr,
  markAllHadir,
  toggleSantriAttendance,
} from '../utils/pondokLogic';
import { ACCENT_THEMES } from '../utils/themeTokens';

interface PatroliViewProps {
  kamarList: Kamar[];
  selectedKamarId: string;
  onSelectKamar: (kamarId: string) => void;
  santriList: Santri[];
  kehadiranList: Kehadiran[];
  catatanList: Catatan[];
  perizinanList: Perizinan[];
  pengurusNama: string;
  warnaAksen?: WarnaAksen;
  onSaveKehadiran: (input: {
    kamarId: string;
    tanggal: string;
    sesi: SesiKehadiran;
    hadirIds: string[];
    izinIds: string[];
    alpaIds: string[];
    isExisting: boolean;
  }) => Promise<void>;
  onOpenSantriSheet: (santri: Santri) => void;
  onOpenCatatanTab?: () => void;
}

export const PatroliView: React.FC<PatroliViewProps> = ({
  kamarList,
  selectedKamarId,
  onSelectKamar,
  santriList,
  kehadiranList,
  catatanList,
  perizinanList,
  pengurusNama,
  warnaAksen = 'emerald',
  onSaveKehadiran,
  onOpenSantriSheet,
  onOpenCatatanTab,
}) => {
  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;
  const today = getTodayDateStr();
  const [sesi, setSesi] = useState<SesiKehadiran>('subuh');
  const [draftMap, setDraftMap] = useState<
    Record<string, { hadirIds: string[]; izinIds: string[]; alpaIds: string[] }>
  >({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeKamar = kamarList.find((k) => k.id === selectedKamarId) || kamarList[0];
  const kamarId = activeKamar?.id || '';
  const docKey = kamarId ? buildKehadiranDocId(kamarId, today, sesi) : '';

  const savedKehadiran = useMemo(
    () => kehadiranList.find((k) => k.kamarId === kamarId && k.tanggal === today && k.sesi === sesi),
    [kehadiranList, kamarId, today, sesi],
  );

  const currentAttendance = useMemo(() => {
    if (docKey && draftMap[docKey]) {
      return draftMap[docKey];
    }
    if (savedKehadiran) {
      return {
        hadirIds: savedKehadiran.hadirIds,
        izinIds: savedKehadiran.izinIds,
        alpaIds: savedKehadiran.alpaIds,
      };
    }
    return { hadirIds: [], izinIds: [], alpaIds: [] };
  }, [docKey, draftMap, savedKehadiran]);

  const roomSantri = useMemo(
    () => santriList.filter((s) => s.kamarId === kamarId && s.status !== 'lulus'),
    [santriList, kamarId],
  );

  const stats = useMemo(
    () =>
      computeKamarHarianStats({
        santriList,
        kehadiran: currentAttendance,
        perizinanList,
        catatanList,
        kamarId,
        tanggal: today,
      }),
    [santriList, currentAttendance, perizinanList, catatanList, kamarId, today],
  );

  const hasUnsavedDraft = Boolean(docKey && draftMap[docKey]);

  const handleToggle = (santriId: string, nextStatus: Exclude<StatusHadirSantri, 'belum'>) => {
    if (!docKey) return;
    setSavedNotice(null);
    const updated = toggleSantriAttendance(currentAttendance, santriId, nextStatus);
    setDraftMap((prev) => ({ ...prev, [docKey]: updated }));
  };

  const handleMarkAllHadir = () => {
    if (!docKey || roomSantri.length === 0) return;
    setSavedNotice(null);
    const updated = markAllHadir(roomSantri);
    setDraftMap((prev) => ({ ...prev, [docKey]: updated }));
  };

  const handleCommit = async () => {
    if (!kamarId || !docKey) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveKehadiran({
        kamarId,
        tanggal: today,
        sesi,
        hadirIds: currentAttendance.hadirIds,
        izinIds: currentAttendance.izinIds,
        alpaIds: currentAttendance.alpaIds,
        isExisting: Boolean(savedKehadiran),
      });
      setDraftMap((prev) => {
        const copy = { ...prev };
        delete copy[docKey];
        return copy;
      });
      const sesiLabel = SESI_LIST.find((s) => s.id === sesi)?.label || sesi;
      setSavedNotice(`${sesiLabel} kamar ${activeKamar?.nama || ''} tersimpan.`);
    } finally {
      setSaving(false);
    }
  };

  if (kamarList.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
        <Users className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Belum Ada Kamar Binaan</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Pengasuh / Admin dapat menambahkan kamar atau mengisi data contoh pondok pada menu Rekap &amp; Pengurus.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Room Selector & Date Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Patroli Harian Asrama
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {formatTanggalDisplay(today)} · Petugas {pengurusNama}
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {kamarList.map((k) => {
            const active = k.id === kamarId;
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => onSelectKamar(k.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? `${accent.activeNav} shadow-xs`
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {k.nama}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Compact Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Hadir Sesi Ini</span>
            <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
            {stats.hadirCount}
            <span className="text-sm font-normal text-slate-400">/{stats.totalSantri}</span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Izin / Sakit</span>
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
            {stats.izinCount}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Alpa / Belum</span>
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
            {stats.alpaCount}
            <span className="text-xs font-normal text-slate-400 ml-1">
              ({stats.belumCount} belum)
            </span>
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Izin Keluar Aktif</span>
            <Users className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums font-mono">
            {stats.izinKeluarAktif}
          </p>
        </div>
      </div>

      {/* Main Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  Absen Cepat
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{activeKamar?.nama}</p>
              </div>
              <button
                type="button"
                onClick={handleMarkAllHadir}
                disabled={roomSantri.length === 0}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${accent.softBg} ${accent.softText}`}
              >
                <CheckCheck className="w-4 h-4" />
                Semua Hadir
              </button>
            </div>

            {/* Session Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Pilih sesi kegiatan">
              {SESI_LIST.map((item) => {
                const isSelected = sesi === item.id;
                const isSaved = kehadiranList.some(
                  (k) => k.kamarId === kamarId && k.tanggal === today && k.sesi === item.id,
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSavedNotice(null);
                      setSesi(item.id);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-emerald-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{item.singkat}</span>
                    {isSaved && (
                      <Check
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {roomSantri.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada santri di kamar ini. Tambahkan santri melalui menu Santri.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="patroli-santri-list">
              {roomSantri.map((santri) => {
                const status = getSantriStatusInKehadiran(currentAttendance, santri.id);
                return (
                  <li
                    key={santri.id}
                    className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenSantriSheet(santri)}
                      className="text-left min-w-0 flex-1 group"
                    >
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 truncate">
                        {santri.nama}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {santri.status === 'aktif'
                          ? 'Di pondok'
                          : santri.status === 'sakit'
                            ? 'Kondisi sakit'
                            : 'Izin keluar'}
                        {' · '}+{santri.poinPositif} /{' '}
                        {santri.poinPelanggaran > 0 ? `-${santri.poinPelanggaran}` : '0'} poin · Ketuk untuk catat
                      </span>
                    </button>

                    {/* Large One-Handed Tap Controls */}
                    <div className="grid grid-cols-3 gap-2 sm:w-64 shrink-0">
                      <button
                        type="button"
                        aria-label={`Hadir ${santri.nama}`}
                        aria-pressed={status === 'hadir'}
                        onClick={() => handleToggle(santri.id, 'hadir')}
                        className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                          status === 'hadir'
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        Hadir
                      </button>
                      <button
                        type="button"
                        aria-label={`Izin ${santri.nama}`}
                        aria-pressed={status === 'izin'}
                        onClick={() => handleToggle(santri.id, 'izin')}
                        className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                          status === 'izin'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        Izin
                      </button>
                      <button
                        type="button"
                        aria-label={`Alpa ${santri.nama}`}
                        aria-pressed={status === 'alpa'}
                        onClick={() => handleToggle(santri.id, 'alpa')}
                        className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                          status === 'alpa'
                            ? 'bg-rose-700 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        Alpa
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Save Footer */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {savedNotice ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{savedNotice}</span>
              ) : hasUnsavedDraft ? (
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  Perubahan absen belum disimpan.
                </span>
              ) : savedKehadiran ? (
                <span>Terakhir dicatat oleh {savedKehadiran.dicatatOlehNama}</span>
              ) : (
                <span>Pilih status hadir santri lalu ketuk Simpan Absen.</span>
              )}
            </div>

            <button
              type="button"
              disabled={saving || roomSantri.length === 0}
              onClick={() => void handleCommit()}
              className={`min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold disabled:opacity-50 transition-colors whitespace-nowrap ${accent.primaryBtn}`}
            >
              {saving ? 'Menyimpan...' : 'Simpan Absen Sesi'}
            </button>
          </div>
        </div>

        {/* Right Column */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Info Kamar {activeKamar?.nama}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {activeKamar?.asrama} · Wali {activeKamar?.waliKamarNama || '-'} · Kapasitas{' '}
              {activeKamar?.kapasitas || 0}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Catatan Kamar Hari Ini
              </h3>
              {onOpenCatatanTab && (
                <button
                  type="button"
                  onClick={onOpenCatatanTab}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Kelola
                </button>
              )}
            </div>
            <div className="mt-3 space-y-2.5">
              {catatanList
                .filter((c) => c.kamarId === kamarId && c.tanggal === today)
                .slice(0, 4)
                .map((c) => (
                  <div
                    key={c.id}
                    className="pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {c.santriNama || c.kamarNama} — {c.judul}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {c.jenis === 'positif'
                        ? `+${c.poin} poin`
                        : c.jenis === 'pelanggaran'
                          ? `-${c.poin} poin`
                          : 'Kesehatan/Kamar'}{' '}
                      · {c.dicatatOlehNama}
                    </p>
                  </div>
                ))}
              {catatanList.filter((c) => c.kamarId === kamarId && c.tanggal === today).length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada catatan pelanggaran atau prestasi hari ini.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
