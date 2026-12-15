import React from 'react';
import { Lock, LogOut } from 'lucide-react';
import { DEFAULT_PONDOK_TAMPILAN, PondokTampilan } from '../types';
import { TEMA_LATAR_INFO } from '../utils/themeTokens';
import { PondokLogo } from './PondokLogo';
import { SantriBackground } from './SantriBackground';

interface AccessDeniedScreenProps {
  tampilan?: PondokTampilan;
  email: string;
  reason: 'not_registered' | 'inactive' | 'unverified';
  onLogout: () => void;
}

export const AccessDeniedScreen: React.FC<AccessDeniedScreenProps> = ({
  tampilan = DEFAULT_PONDOK_TAMPILAN,
  email,
  reason,
  onLogout,
}) => {
  const temaInfo = TEMA_LATAR_INFO[tampilan.temaLatar] || TEMA_LATAR_INFO.zamrud;

  const title =
    reason === 'inactive'
      ? 'Akun Pengurus Dinonaktifkan'
      : reason === 'unverified'
        ? 'Email Google Belum Terverifikasi'
        : 'Akses Khusus Pengurus Terdaftar';

  const description =
    reason === 'inactive'
      ? 'Akun Anda saat ini berstatus nonaktif di daftar pengurus pondok. Hubungi Pengasuh / Admin Pondok jika Anda masih bertugas.'
      : reason === 'unverified'
        ? 'Silakan verifikasi alamat email Google Anda terlebih dahulu sebelum masuk ke data pondok.'
        : 'Akun Google ini belum terdaftar pada daftar putih pengurus pondok. Data santri dan asrama terkunci demi keamanan privasi pondok.';

  return (
    <div className={`relative min-h-screen ${temaInfo.canvasClass} flex items-center justify-center p-4`}>
      <SantriBackground tema={tampilan.temaLatar} />

      <div className="relative z-10 w-full max-w-md bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <PondokLogo
              logoDataUrl={tampilan.logoDataUrl}
              ikonPreset={tampilan.ikonPreset}
              warnaAksen={tampilan.warnaAksen}
              namaPondok={tampilan.namaPondok}
              sizeClass="w-10 h-10 rounded-xl"
            />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {tampilan.namaPondok}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
        </div>

        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>

        <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-4 py-3 text-sm">
          <span className="text-slate-500 dark:text-slate-400">Email saat ini: </span>
          <span className="font-semibold text-slate-900 dark:text-slate-100 break-all">{email}</span>
        </div>

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Minta Admin / Pengasuh untuk menambahkan email di atas pada menu Rekap &amp; Pengurus.
        </p>

        <button
          type="button"
          onClick={onLogout}
          className="mt-6 w-full min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Keluar &amp; Ganti Akun Google
        </button>
      </div>
    </div>
  );
};
