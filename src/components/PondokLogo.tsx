import React, { useState } from 'react';
import { IkonPreset, WarnaAksen } from '../types';
import { ACCENT_THEMES } from '../utils/themeTokens';

interface PondokLogoProps {
  logoDataUrl: string;
  ikonPreset: IkonPreset;
  warnaAksen: WarnaAksen;
  namaPondok: string;
  sizeClass?: string;
}

export const PondokLogo: React.FC<PondokLogoProps> = ({
  logoDataUrl,
  ikonPreset,
  warnaAksen,
  namaPondok,
  sizeClass = 'w-10 h-10 rounded-xl',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = ACCENT_THEMES[warnaAksen] || ACCENT_THEMES.emerald;

  if (logoDataUrl && !imgFailed) {
    return (
      <img
        src={logoDataUrl}
        alt={`Logo ${namaPondok}`}
        onError={() => setImgFailed(true)}
        referrerPolicy="no-referrer"
        className={`${sizeClass} object-cover bg-white border border-slate-200 dark:border-slate-700 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${accent.logoBg} text-white flex items-center justify-center shrink-0 p-2 shadow-xs`}
      aria-label={`Logo ${namaPondok}`}
    >
      {ikonPreset === 'kitab' ? (
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22V5.5Z" />
          <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5A2.5 2.5 0 0 1 22 22V5.5Z" />
          <path d="M6 8h3M15 8h3" />
        </svg>
      ) : ikonPreset === 'bulan' ? (
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
          <path d="M14.5 3.5a8.5 8.5 0 1 0 6.8 13.6 7 7 0 0 1-8.9-8.9 8.4 8.4 0 0 1 2.1-4.7Z" />
          <path d="M18.2 5.2l.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2.7-1.6Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3c-2.8 2.4-5 4.8-5 8v9h10v-9c0-3.2-2.2-5.6-5-8Z" />
          <path d="M4 13v7h3M17 20h3v-7" />
          <path d="M10.5 20v-3.5a1.5 1.5 0 0 1 3 0V20" />
        </svg>
      )}
    </div>
  );
};
