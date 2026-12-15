export type PeranPengurus = 'admin' | 'pengurus';

export type StatusSantri = 'aktif' | 'pulang' | 'sakit' | 'lulus';

export type SesiKehadiran =
  | 'subuh'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya'
  | 'kebersihan'
  | 'kajian';

export type JenisCatatan = 'positif' | 'pelanggaran' | 'kesehatan' | 'kamar';

export type StatusPerizinan = 'keluar' | 'kembali' | 'terlambat';

export type StatusHadirSantri = 'hadir' | 'izin' | 'alpa' | 'belum';

export type TemaLatar = 'zamrud' | 'kitab' | 'malam';

export type IkonPreset = 'masjid' | 'kitab' | 'bulan';

export type WarnaAksen = 'emerald' | 'teal' | 'amber' | 'slate';

export interface PondokTampilan {
  id: string;
  namaPondok: string;
  subjudul: string;
  logoDataUrl: string;
  ikonPreset: IkonPreset;
  temaLatar: TemaLatar;
  warnaAksen: WarnaAksen;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const DEFAULT_PONDOK_TAMPILAN: PondokTampilan = {
  id: 'utama',
  namaPondok: 'Amanah Pondok',
  subjudul: 'Aplikasi Pengurus Pesantren',
  logoDataUrl: '',
  ikonPreset: 'masjid',
  temaLatar: 'zamrud',
  warnaAksen: 'emerald',
  updatedBy: '',
};

export const BOOTSTRAP_ADMIN_EMAIL = 'wildan.anshari57@gmail.com';

// Verbatim constraints synced with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  emailMax: 120,
  namaMax: 80,
  subjudulMax: 100,
  logoDataMax: 180000,
  kamarNamaMax: 60,
  nisMax: 30,
  asalKotaMax: 60,
  catatanRingkasMax: 300,
  judulMax: 100,
  deskripsiMax: 400,
  keperluanMax: 160,
  penjemputMax: 80,
  waktuMax: 40,
  idMax: 64,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const SESI_LIST: { id: SesiKehadiran; label: string; singkat: string }[] = [
  { id: 'subuh', label: 'Shalat Subuh', singkat: 'Subuh' },
  { id: 'dzuhur', label: 'Shalat Dzuhur', singkat: 'Dzuhur' },
  { id: 'ashar', label: 'Shalat Ashar', singkat: 'Ashar' },
  { id: 'maghrib', label: 'Shalat Maghrib', singkat: 'Maghrib' },
  { id: 'isya', label: 'Shalat Isya', singkat: 'Isya' },
  { id: 'kebersihan', label: 'Kebersihan Kamar', singkat: 'Bersih' },
  { id: 'kajian', label: 'Kajian Kitab', singkat: 'Kajian' },
];

export interface PengurusAkses {
  id: string;
  email: string;
  nama: string;
  peran: PeranPengurus;
  kamarIds: string[];
  aktif: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Kamar {
  id: string;
  nama: string;
  asrama: string;
  kapasitas: number;
  waliKamarNama: string;
  aktif: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Santri {
  id: string;
  nama: string;
  nis: string;
  kamarId: string;
  kamarNama: string;
  asalKota: string;
  status: StatusSantri;
  poinPositif: number;
  poinPelanggaran: number;
  catatanRingkas: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Kehadiran {
  id: string;
  kamarId: string;
  tanggal: string;
  sesi: SesiKehadiran;
  hadirIds: string[];
  izinIds: string[];
  alpaIds: string[];
  dicatatOlehNama: string;
  dicatatOlehUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Catatan {
  id: string;
  santriId: string;
  santriNama: string;
  kamarId: string;
  kamarNama: string;
  jenis: JenisCatatan;
  judul: string;
  deskripsi: string;
  poin: number;
  tanggal: string;
  dicatatOlehNama: string;
  dicatatOlehUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Perizinan {
  id: string;
  santriId: string;
  santriNama: string;
  kamarId: string;
  kamarNama: string;
  keperluan: string;
  penjemput: string;
  waktuKeluar: string;
  estimasiKembali: string;
  waktuKembali: string;
  status: StatusPerizinan;
  dicatatOlehNama: string;
  dicatatOlehUid: string;
  dikembalikanOlehNama: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KamarHarianStats {
  totalSantri: number;
  hadirCount: number;
  izinCount: number;
  alpaCount: number;
  belumCount: number;
  izinKeluarAktif: number;
  catatanHariIni: number;
}
