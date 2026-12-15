import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, UserPlus, X } from 'lucide-react';
import { FIELD_LIMITS, Kamar, Santri, WarnaAksen } from '../types';
import { validateSantriInput } from '../utils/pondokLogic';
import { ACCENT_THEMES } from '../utils/themeTokens';

interface SantriViewProps {
  kamarList: Kamar[];
  santriList: Santri[];
  selectedKamarId: string;
  warnaAksen?: WarnaAksen;
  onSelectKamar: (kamarId: string) => void;
  onOpenSantriSheet: (santri: Santri) => void;
  onCreateSantri: (input: {
    nama: string;
    nis: string;
    kamarId: string;
    kamarNama: string;
    asalKota: string;
    status: Santri['status'];
    catatanRingkas: string;
  }) => Promise<void>;
}

export const SantriView: React.FC<SantriViewProps> = ({
  kamarList,
  santriList,
  selectedKamarId,
  warnaAksen = 'emerald',
  onSelectKamar,
  onOpenSantriSheet,
  onCreateSantri,
}) => {
  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;
  const [search, setSearch] = useState('');
  const [filterKamar, setFilterKamar] = useState<string>('semua');
  const [showAddForm, setShowAddForm] = useState(false);

  const [nama, setNama] = useState('');
  const [nis, setNis] = useState('');
  const [kamarId, setKamarId] = useState(selectedKamarId || kamarList[0]?.id || '');
  const [asalKota, setAsalKota] = useState('');
  const [catatanRingkas, setCatatanRingkas] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredSantri = useMemo(() => {
    const q = search.trim().toLowerCase();
    return santriList.filter((s) => {
      if (filterKamar !== 'semua' && s.kamarId !== filterKamar) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.asalKota.toLowerCase().includes(q) ||
        s.kamarNama.toLowerCase().includes(q)
      );
    });
  }, [santriList, filterKamar, search]);

  const handleOpenAdd = () => {
    setErrorMsg(null);
    setKamarId(
      filterKamar !== 'semua'
        ? filterKamar
        : selectedKamarId || kamarList[0]?.id || '',
    );
    setShowAddForm(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSantriInput({
      nama,
      nis,
      kamarId,
      asalKota,
      catatanRingkas,
    });
    if (err) {
      setErrorMsg(err);
      return;
    }
    const targetKamar = kamarList.find((k) => k.id === kamarId);
    if (!targetKamar) {
      setErrorMsg('Pilih kamar santri terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onCreateSantri({
        nama: nama.trim(),
        nis: nis.trim(),
        kamarId: targetKamar.id,
        kamarNama: targetKamar.nama,
        asalKota: asalKota.trim(),
        status: 'aktif',
        catatanRingkas: catatanRingkas.trim(),
      });
      setNama('');
      setNis('');
      setAsalKota('');
      setCatatanRingkas('');
      setShowAddForm(false);
      onSelectKamar(targetKamar.id);
    } catch (errCreate) {
      setErrorMsg(errCreate instanceof Error ? errCreate.message : 'Gagal menambah santri.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Data Santri per Kamar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Santri tidak menggunakan HP · Ketuk nama santri untuk catat, ubah, atau hapus
          </p>
        </div>

        <button
          type="button"
          disabled={kamarList.length === 0}
          onClick={handleOpenAdd}
          className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${accent.primaryBtn}`}
        >
          <UserPlus className="w-4 h-4" />
          Tambah Santri
        </button>
      </div>

      {/* Search & Room Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cari-santri" className="sr-only">
            Cari nama santri atau NIS
          </label>
          <input
            id="cari-santri"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, atau asal kota..."
            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setFilterKamar('semua')}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              filterKamar === 'semua'
                ? 'bg-slate-900 dark:bg-emerald-700 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Semua Kamar ({santriList.length})
          </button>
          {kamarList.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setFilterKamar(k.id)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                filterKamar === k.id
                  ? 'bg-slate-900 dark:bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {k.nama}
            </button>
          ))}
        </div>
      </div>

      {/* Santri List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filteredSantri.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Tidak ada data santri yang cocok.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Gunakan tombol Tambah Santri untuk mendaftarkan penghuni kamar baru.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="santri-directory-list">
            {filteredSantri.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onOpenSantriSheet(s)}
                  className="w-full min-h-[64px] px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {s.nama}
                      </span>
                      {s.status !== 'aktif' && (
                        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                          · {s.status === 'pulang' ? 'Izin Keluar' : s.status === 'sakit' ? 'Sakit' : 'Lulus'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                      {s.kamarNama} · NIS {s.nis || '-'} · {s.asalKota || 'Asal belum diisi'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums font-mono text-xs">
                      <span
                        className={
                          s.poinPositif > 0
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-slate-400'
                        }
                      >
                        +{s.poinPositif}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                      <span
                        className={
                          s.poinPelanggaran > 0
                            ? 'text-rose-700 dark:text-rose-400 font-semibold'
                            : 'text-slate-400'
                        }
                      >
                        {s.poinPelanggaran > 0 ? `-${s.poinPelanggaran}` : '0'}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Add Santri Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Santri Baru"
        >
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Tambah Santri Baru</h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Tutup form tambah santri"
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
              <label htmlFor="new-santri-nama" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Lengkap Santri
              </label>
              <input
                id="new-santri-nama"
                type="text"
                required
                maxLength={FIELD_LIMITS.namaMax}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Muhammad Zaki Pratama"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-santri-nis" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  NIS / Nomor Induk
                </label>
                <input
                  id="new-santri-nis"
                  type="text"
                  maxLength={FIELD_LIMITS.nisMax}
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  placeholder="2026105"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="new-santri-kamar" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kamar Binaan
                </label>
                <select
                  id="new-santri-kamar"
                  value={kamarId}
                  onChange={(e) => setKamarId(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {kamarList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="new-santri-asal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Asal Kota / Kabupaten
              </label>
              <input
                id="new-santri-asal"
                type="text"
                maxLength={FIELD_LIMITS.asalKotaMax}
                value={asalKota}
                onChange={(e) => setAsalKota(e.target.value)}
                placeholder="Contoh: Gresik"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="new-santri-catatan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Kesehatan / Khusus (Opsional)
              </label>
              <input
                id="new-santri-catatan"
                type="text"
                maxLength={FIELD_LIMITS.catatanRingkasMax}
                value={catatanRingkas}
                onChange={(e) => setCatatanRingkas(e.target.value)}
                placeholder="Contoh: Alergi debu / riwayat asma ringan"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[48px] px-4 py-3 rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2 ${accent.primaryBtn}`}
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Menyimpan...' : 'Simpan Data Santri'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
