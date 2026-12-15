import React from 'react';
import { ShieldCheck, WifiOff, Smartphone, Users, Play } from 'lucide-react';
import { DEFAULT_PONDOK_TAMPILAN, PondokTampilan } from '../types';
import { ACCENT_THEMES, TEMA_LATAR_INFO } from '../utils/themeTokens';
import { PondokLogo } from './PondokLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { SantriBackground } from './SantriBackground';

interface LoginScreenProps {
  tampilan?: PondokTampilan;
  onGoogleLogin: () => void;
  onStartDemo: () => void;
  loading: boolean;
  errorMsg: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  tampilan = DEFAULT_PONDOK_TAMPILAN,
  onGoogleLogin,
  onStartDemo,
  loading,
  errorMsg,
}) => {
  const temaInfo = TEMA_LATAR_INFO[tampilan.temaLatar] || TEMA_LATAR_INFO.zamrud;
  const accent = ACCENT_THEMES[tampilan.warnaAksen] || ACCENT_THEMES.emerald;

  return (
    <div className={`relative min-h-screen ${temaInfo.canvasClass} flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8`}>
      <SantriBackground tema={tampilan.temaLatar} />

      <main className="relative z-10 my-auto mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <section className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-3">
            <PondokLogo
              logoDataUrl={tampilan.logoDataUrl}
              ikonPreset={tampilan.ikonPreset}
              warnaAksen={tampilan.warnaAksen}
              namaPondok={tampilan.namaPondok}
              sizeClass="w-12 h-12 rounded-2xl"
            />
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {tampilan.namaPondok}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tampilan.subjudul || 'Aplikasi Lapangan Pengurus Pesantren'}
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
            Catatan santri satu tangan, tetap jalan meski sinyal lemah.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            Dirancang khusus untuk ustadz dan wali kamar saat keliling asrama. Santri tidak memakai HP sama sekali; seluruh absen, poin, izin keluar, dan rekap harian dicatat cepat oleh pengurus terdaftar.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Khusus Pengurus</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Hanya akun Google terdaftar yang bisa masuk.
              </p>
            </div>
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <WifiOff className="w-5 h-5 text-emerald-700 dark:text-emerald-400 mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Siap Offline</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tersimpan di HP dan otomatis sinkron saat online.
              </p>
            </div>
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <Users className="w-5 h-5 text-emerald-700 dark:text-emerald-400 mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Isolasi Kamar</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Wali kamar kelola penuh kamar binaannya.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6">
          <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm max-w-md mx-auto lg:ml-auto">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Masuk Pengurus</h2>
              <PWAInstallButton />
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Gunakan akun Google resmi yang telah didaftarkan oleh Pengasuh / Admin Pondok.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-3.5 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={onGoogleLogin}
              disabled={loading}
              className={`mt-6 w-full min-h-[52px] px-5 py-3.5 rounded-xl text-base font-semibold disabled:opacity-60 transition-colors flex items-center justify-center gap-3 shadow-sm ${accent.primaryBtn}`}
            >
              <svg className="w-5 h-5 shrink-0 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              {loading ? 'Memeriksa Akun...' : 'Masuk dengan Google'}
            </button>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ingin melihat alur penggunaan sebelum mendaftarkan email pengurus?
              </p>
              <button
                type="button"
                onClick={onStartDemo}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                Coba Simulasi Lapangan (Data Contoh)
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Smartphone className="w-4 h-4 shrink-0 text-slate-400" />
              <span>Siap dipasang di HP Android (APK) dan Windows PC.</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
