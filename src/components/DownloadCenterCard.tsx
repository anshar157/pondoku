import React, { useState } from 'react';
import { Check, Copy, Download, Laptop, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const DownloadCenterCard: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [platformTab, setPlatformTab] = useState<'android' | 'windows'>('android');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const buildCmd = 'npm run build && npx cap add android && npx cap sync android';

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(buildCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Download className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Pasang Aplikasi ke HP Android &amp; Windows
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bisa dipasang langsung agar berjalan offline di HP maupun laptop/PC Windows, atau di-build menjadi file APK Android.
            </p>
          </div>
        </div>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={() => void install()}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Pasang Sekarang (HP / Windows)
          </button>
        )}
      </div>

      {/* Platform Selector Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl max-w-md" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={platformTab === 'android'}
          onClick={() => setPlatformTab('android')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            platformTab === 'android'
              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          HP Android (APK)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={platformTab === 'windows'}
          onClick={() => setPlatformTab('windows')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
            platformTab === 'windows'
              ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Laptop className="w-4 h-4 shrink-0" />
          Windows PC / Laptop
        </button>
      </div>

      {platformTab === 'android' ? (
        <div className="space-y-3">
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Cara 1 — Pasang Langsung di HP
              </span>
              Buka alamat aplikasi ini di Chrome Android, lalu ketuk <strong>Pasang Sekarang</strong> atau menu titik tiga &rarr; <strong>Tambahkan ke Layar Utama</strong>. Aplikasi berjalan penuh tanpa bilah browser dan siap offline.
            </li>
            <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Cara 2 — Unduh APK Otomatis (GitHub)
              </span>
              Unggah proyek ini ke GitHub, buka tab <strong>Actions</strong> &rarr; jalankan <strong>Build Android APK</strong>, lalu unduh file <code>amanah-pondok-apk</code> berisi <code>app-debug.apk</code> siap instal.
            </li>
            <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
              <span className="font-bold text-slate-900 dark:text-white block mb-1">
                Cara 3 — Build APK di Laptop
              </span>
              Jalankan perintah sinkronisasi Capacitor lalu buka folder <code>android</code> dengan Android Studio dan pilih <strong>Build APK(s)</strong>.
            </li>
          </ol>

          <div className="rounded-xl bg-slate-900 text-slate-100 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <code className="text-xs font-mono truncate">{buildCmd}</code>
            <button
              type="button"
              onClick={() => void handleCopyCmd()}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCmd ? 'Disalin' : 'Salin'}
            </button>
          </div>
        </div>
      ) : (
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">
              1. Buka di Edge / Chrome Windows
            </span>
            Akses alamat aplikasi ini di Microsoft Edge atau Google Chrome pada komputer/laptop Windows 10 atau Windows 11 tata usaha pondok.
          </li>
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">
              2. Klik Ikon Instal di Bilah Alamat
            </span>
            Klik tombol <strong>Pasang Sekarang</strong> di atas, atau klik ikon layar panah di ujung kanan kotak alamat browser lalu pilih <strong>Install Amanah Pondok</strong>.
          </li>
          <li className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5">
            <span className="font-bold text-slate-900 dark:text-white block mb-1">
              3. Jalan Seperti Aplikasi Desktop
            </span>
            Ikon aplikasi langsung muncul di <strong>Desktop &amp; Start Menu Windows</strong>, terbuka di jendela tersendiri tanpa tab browser, dan tetap menyimpan data lokal saat Wi-Fi mati.
          </li>
        </ol>
      )}
    </div>
  );
};
