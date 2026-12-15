import React, { useRef, useState } from 'react';
import { Check, Palette, RotateCcw, Upload } from 'lucide-react';
import {
  DEFAULT_PONDOK_TAMPILAN,
  FIELD_LIMITS,
  IkonPreset,
  PondokTampilan,
  TemaLatar,
  WarnaAksen,
} from '../types';
import { compressLogoFile } from '../utils/imageUtils';
import { validatePondokTampilanInput } from '../utils/pondokLogic';
import { ACCENT_THEMES, TEMA_LATAR_INFO } from '../utils/themeTokens';
import { PondokLogo } from './PondokLogo';

interface BrandingEditorCardProps {
  tampilan: PondokTampilan;
  onSaveTampilan: (
    next: Omit<PondokTampilan, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
}

const IKON_OPTIONS: { id: IkonPreset; label: string }[] = [
  { id: 'masjid', label: 'Kubah Masjid' },
  { id: 'kitab', label: 'Kitab Terbuka' },
  { id: 'bulan', label: 'Bulan Bintang' },
];

const AKSEN_OPTIONS: { id: WarnaAksen; label: string; dot: string }[] = [
  { id: 'emerald', label: 'Hijau Zamrud', dot: 'bg-emerald-700' },
  { id: 'teal', label: 'Biru Telaga', dot: 'bg-teal-700' },
  { id: 'amber', label: 'Emas Kitab', dot: 'bg-amber-700' },
  { id: 'slate', label: 'Abu Arsitektur', dot: 'bg-slate-800' },
];

export const BrandingEditorCard: React.FC<BrandingEditorCardProps> = ({
  tampilan,
  onSaveTampilan,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [namaPondok, setNamaPondok] = useState(tampilan.namaPondok);
  const [subjudul, setSubjudul] = useState(tampilan.subjudul);
  const [logoDataUrl, setLogoDataUrl] = useState(tampilan.logoDataUrl);
  const [ikonPreset, setIkonPreset] = useState<IkonPreset>(tampilan.ikonPreset);
  const [temaLatar, setTemaLatar] = useState<TemaLatar>(tampilan.temaLatar);
  const [warnaAksen, setWarnaAksen] = useState<WarnaAksen>(tampilan.warnaAksen);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    try {
      const compressed = await compressLogoFile(file);
      setLogoDataUrl(compressed);
      setMsg({ type: 'ok', text: 'Logo siap. Tekan Simpan Tampilan Pondok untuk menerapkan.' });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memproses gambar logo.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePondokTampilanInput({ namaPondok, subjudul, logoDataUrl });
    if (err) {
      setMsg({ type: 'err', text: err });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await onSaveTampilan({
        namaPondok: namaPondok.trim(),
        subjudul: subjudul.trim(),
        logoDataUrl,
        ikonPreset,
        temaLatar,
        warnaAksen,
      });
      setMsg({ type: 'ok', text: 'Logo dan tema pondok berhasil disimpan.' });
    } catch (errSave) {
      setMsg({
        type: 'err',
        text: errSave instanceof Error ? errSave.message : 'Gagal menyimpan tampilan pondok.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Editor Logo &amp; Tema Santri
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unggah logo pondok, ubah nama, dan pilih latar belakang bernuansa pesantren.
            </p>
          </div>
        </div>
      </div>

      {/* Live Preview Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <PondokLogo
            logoDataUrl={logoDataUrl}
            ikonPreset={ikonPreset}
            warnaAksen={warnaAksen}
            namaPondok={namaPondok || DEFAULT_PONDOK_TAMPILAN.namaPondok}
            sizeClass="w-14 h-14 rounded-2xl"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {namaPondok || DEFAULT_PONDOK_TAMPILAN.namaPondok}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subjudul || DEFAULT_PONDOK_TAMPILAN.subjudul}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => void handleUploadLogo(e)}
            className="hidden"
            aria-label="Pilih gambar logo pondok"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Unggah Logo
          </button>
          {logoDataUrl && (
            <button
              type="button"
              onClick={() => setLogoDataUrl('')}
              aria-label="Kembalikan ke ikon bawaan"
              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="brand-nama-pondok"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Nama Pondok / Aplikasi
          </label>
          <input
            id="brand-nama-pondok"
            type="text"
            maxLength={FIELD_LIMITS.namaMax}
            value={namaPondok}
            onChange={(e) => setNamaPondok(e.target.value)}
            placeholder="Contoh: Ponpes Darul Amanah"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label
            htmlFor="brand-subjudul"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Subjudul / Motto Singkat
          </label>
          <input
            id="brand-subjudul"
            type="text"
            maxLength={FIELD_LIMITS.subjudulMax}
            value={subjudul}
            onChange={(e) => setSubjudul(e.target.value)}
            placeholder="Contoh: Berilmu & Berakhlakul Karimah"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Preset Ikon Bawaan (jika belum unggah foto) */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Ikon Bawaan (Dipakai bila tidak mengunggah foto logo)
        </span>
        <div className="grid grid-cols-3 gap-2">
          {IKON_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setIkonPreset(opt.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                ikonPreset === opt.id
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-500'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pilihan Latar Belakang Santri */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Nuansa Latar Belakang Santri
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(Object.keys(TEMA_LATAR_INFO) as TemaLatar[]).map((key) => {
            const info = TEMA_LATAR_INFO[key];
            const active = temaLatar === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTemaLatar(key)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-emerald-700 ring-2 ring-emerald-600/20 bg-emerald-50/50 dark:bg-emerald-950/40 dark:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-md border shrink-0 ${info.swatchClass}`} />
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {info.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {info.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Warna Aksen */}
      <div>
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Warna Tombol Utama
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {AKSEN_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setWarnaAksen(opt.id)}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                warnaAksen === opt.id
                  ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${opt.dot}`} />
              <span className="truncate">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div
          role={msg.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
            msg.type === 'err'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className={`w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${accent.primaryBtn} disabled:opacity-60`}
      >
        <Check className="w-4 h-4" />
        {saving ? 'Menyimpan...' : 'Simpan Tampilan Pondok'}
      </button>
    </form>
  );
};
