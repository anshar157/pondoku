import { TemaLatar, WarnaAksen } from '../types';

export interface AccentThemeClasses {
  primaryBtn: string;
  softBg: string;
  softText: string;
  navText: string;
  ring: string;
  logoBg: string;
  activeNav: string;
}

export const ACCENT_THEMES: Record<WarnaAksen, AccentThemeClasses> = {
  emerald: {
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    softText: 'text-emerald-800 dark:text-emerald-300',
    navText: 'text-emerald-700 dark:text-emerald-400',
    ring: 'focus:ring-emerald-600',
    logoBg: 'bg-emerald-700',
    activeNav: 'bg-emerald-700 text-white',
  },
  teal: {
    primaryBtn: 'bg-teal-700 hover:bg-teal-800 text-white',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    softText: 'text-teal-800 dark:text-teal-300',
    navText: 'text-teal-700 dark:text-teal-400',
    ring: 'focus:ring-teal-600',
    logoBg: 'bg-teal-700',
    activeNav: 'bg-teal-700 text-white',
  },
  amber: {
    primaryBtn: 'bg-amber-700 hover:bg-amber-800 text-white',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    softText: 'text-amber-900 dark:text-amber-300',
    navText: 'text-amber-700 dark:text-amber-400',
    ring: 'focus:ring-amber-600',
    logoBg: 'bg-amber-700',
    activeNav: 'bg-amber-700 text-white',
  },
  slate: {
    primaryBtn: 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    softText: 'text-slate-800 dark:text-slate-200',
    navText: 'text-slate-900 dark:text-white',
    ring: 'focus:ring-slate-600',
    logoBg: 'bg-slate-800',
    activeNav: 'bg-slate-900 dark:bg-slate-700 text-white',
  },
};

export const TEMA_LATAR_INFO: Record<
  TemaLatar,
  { label: string; desc: string; canvasClass: string; swatchClass: string }
> = {
  zamrud: {
    label: 'Zamrud Islami',
    desc: 'Hijau pesantren lembut dengan motif bintang delapan islami',
    canvasClass: 'bg-[#F3F9F5] text-slate-900',
    swatchClass: 'bg-[#E6F4EC] border-emerald-400',
  },
  kitab: {
    label: 'Kitab Kuning Klasik',
    desc: 'Krem hangat kertas kitab dengan ornamen bingkai madrasah',
    canvasClass: 'bg-[#FAF5E8] text-stone-900',
    swatchClass: 'bg-[#F5EBD0] border-amber-500',
  },
  malam: {
    label: 'Malam Masjid',
    desc: 'Biru malam tenang dengan siluet kubah masjid & bulan sabit',
    canvasClass: 'bg-[#0B1320] text-slate-100',
    swatchClass: 'bg-[#121D31] border-slate-600',
  },
};
