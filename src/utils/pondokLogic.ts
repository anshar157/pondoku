import {
  Catatan,
  FIELD_LIMITS,
  KamarHarianStats,
  Kehadiran,
  Perizinan,
  Santri,
  SesiKehadiran,
  StatusHadirSantri,
} from '../types';

export function emailToDocId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

export function slugifyId(prefix: string, text: string): string {
  const clean = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${clean || 'item'}_${suffix}`;
}

export function getTodayDateStr(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTimeHHmm(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatTanggalDisplay(dateStr: string): string {
  if (!FIELD_LIMITS.datePattern.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  return `${d} ${months[(m - 1) % 12]} ${y}`;
}

export function buildKehadiranDocId(kamarId: string, tanggal: string, sesi: SesiKehadiran): string {
  return `${kamarId}__${tanggal}__${sesi}`;
}

export function getSantriStatusInKehadiran(
  kehadiran: Pick<Kehadiran, 'hadirIds' | 'izinIds' | 'alpaIds'> | undefined,
  santriId: string,
): StatusHadirSantri {
  if (!kehadiran) return 'belum';
  if (kehadiran.hadirIds.includes(santriId)) return 'hadir';
  if (kehadiran.izinIds.includes(santriId)) return 'izin';
  if (kehadiran.alpaIds.includes(santriId)) return 'alpa';
  return 'belum';
}

export function toggleSantriAttendance(
  current: { hadirIds: string[]; izinIds: string[]; alpaIds: string[] },
  santriId: string,
  nextStatus: Exclude<StatusHadirSantri, 'belum'>,
): { hadirIds: string[]; izinIds: string[]; alpaIds: string[] } {
  const hadirIds = current.hadirIds.filter((id) => id !== santriId);
  const izinIds = current.izinIds.filter((id) => id !== santriId);
  const alpaIds = current.alpaIds.filter((id) => id !== santriId);

  if (nextStatus === 'hadir') hadirIds.push(santriId);
  if (nextStatus === 'izin') izinIds.push(santriId);
  if (nextStatus === 'alpa') alpaIds.push(santriId);

  return { hadirIds, izinIds, alpaIds };
}

export function markAllHadir(santriList: Pick<Santri, 'id' | 'status'>[]): {
  hadirIds: string[];
  izinIds: string[];
  alpaIds: string[];
} {
  const hadirIds: string[] = [];
  const izinIds: string[] = [];
  for (const s of santriList) {
    if (s.status === 'pulang' || s.status === 'sakit') {
      izinIds.push(s.id);
    } else if (s.status === 'aktif') {
      hadirIds.push(s.id);
    }
  }
  return { hadirIds, izinIds, alpaIds: [] };
}

export function computeKamarHarianStats(params: {
  santriList: Santri[];
  kehadiran?: Pick<Kehadiran, 'hadirIds' | 'izinIds' | 'alpaIds'>;
  perizinanList: Perizinan[];
  catatanList: Catatan[];
  kamarId: string;
  tanggal: string;
}): KamarHarianStats {
  const { santriList, kehadiran, perizinanList, catatanList, kamarId, tanggal } = params;
  const roomSantri = santriList.filter((s) => s.kamarId === kamarId && s.status !== 'lulus');
  const activeIds = new Set(roomSantri.map((s) => s.id));

  const hadirCount = kehadiran
    ? kehadiran.hadirIds.filter((id) => activeIds.has(id)).length
    : 0;
  const izinCount = kehadiran
    ? kehadiran.izinIds.filter((id) => activeIds.has(id)).length
    : 0;
  const alpaCount = kehadiran
    ? kehadiran.alpaIds.filter((id) => activeIds.has(id)).length
    : 0;
  const belumCount = Math.max(0, roomSantri.length - hadirCount - izinCount - alpaCount);

  const izinKeluarAktif = perizinanList.filter(
    (p) => p.kamarId === kamarId && p.status !== 'kembali',
  ).length;

  const catatanHariIni = catatanList.filter(
    (c) => c.kamarId === kamarId && c.tanggal === tanggal,
  ).length;

  return {
    totalSantri: roomSantri.length,
    hadirCount,
    izinCount,
    alpaCount,
    belumCount,
    izinKeluarAktif,
    catatanHariIni,
  };
}

export interface SantriRekapRow {
  santri: Santri;
  sesiHadir: number;
  sesiIzin: number;
  sesiAlpa: number;
  persenHadir: number;
  izinKeluarAktif: number;
  jumlahCatatan: number;
}

export function computeSantriRekapRows(params: {
  santriList: Santri[];
  kehadiranList: Kehadiran[];
  catatanList: Catatan[];
  perizinanList: Perizinan[];
  tanggal?: string;
}): SantriRekapRow[] {
  const { santriList, kehadiranList, catatanList, perizinanList, tanggal } = params;
  const filteredKehadiran = tanggal
    ? kehadiranList.filter((k) => k.tanggal === tanggal)
    : kehadiranList;

  return santriList.map((santri) => {
    const roomKehadiran = filteredKehadiran.filter((k) => k.kamarId === santri.kamarId);
    let sesiHadir = 0;
    let sesiIzin = 0;
    let sesiAlpa = 0;
    for (const k of roomKehadiran) {
      if (k.hadirIds.includes(santri.id)) sesiHadir += 1;
      else if (k.izinIds.includes(santri.id)) sesiIzin += 1;
      else if (k.alpaIds.includes(santri.id)) sesiAlpa += 1;
    }
    const totalTercatat = sesiHadir + sesiIzin + sesiAlpa;
    const persenHadir = totalTercatat > 0 ? Math.round((sesiHadir / totalTercatat) * 100) : 100;

    const izinKeluarAktif = perizinanList.filter(
      (p) => p.santriId === santri.id && p.status !== 'kembali',
    ).length;

    const jumlahCatatan = catatanList.filter(
      (c) => c.santriId === santri.id && (!tanggal || c.tanggal === tanggal),
    ).length;

    return {
      santri,
      sesiHadir,
      sesiIzin,
      sesiAlpa,
      persenHadir,
      izinKeluarAktif,
      jumlahCatatan,
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRekapCsv(rows: SantriRekapRow[], tanggal: string): string {
  const header = [
    'Tanggal Rekap',
    'NIS',
    'Nama Santri',
    'Kamar',
    'Status',
    'Hadir Sesi',
    'Izin Sesi',
    'Alpa Sesi',
    'Persentase Hadir (%)',
    'Poin Positif',
    'Poin Pelanggaran',
    'Izin Keluar Aktif',
  ];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        tanggal,
        r.santri.nis || '-',
        r.santri.nama,
        r.santri.kamarNama,
        r.santri.status,
        r.sesiHadir,
        r.sesiIzin,
        r.sesiAlpa,
        r.persenHadir,
        r.santri.poinPositif,
        r.santri.poinPelanggaran,
        r.izinKeluarAktif,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}

export function buildWhatsappSummary(params: {
  kamarNama: string;
  tanggal: string;
  stats: KamarHarianStats;
  pendingIzin: Perizinan[];
  recentCatatan: Catatan[];
}): string {
  const { kamarNama, tanggal, stats, pendingIzin, recentCatatan } = params;
  const lines = [
    `*LAPORAN HARIAN PONDOK — ${kamarNama}*`,
    `Tanggal: ${formatTanggalDisplay(tanggal)}`,
    `Jumlah Santri: ${stats.totalSantri}`,
    `• Hadir sesi terakhir: ${stats.hadirCount} santri`,
    `• Izin/Sakit: ${stats.izinCount} santri`,
    `• Alpa: ${stats.alpaCount} santri`,
    `• Izin Keluar Aktif: ${pendingIzin.length} santri`,
  ];

  if (pendingIzin.length > 0) {
    lines.push('', '*Santri Masih di Luar Pondok:*');
    for (const p of pendingIzin.slice(0, 8)) {
      lines.push(`- ${p.santriNama} (${p.keperluan}, est. kembali ${p.estimasiKembali || '-'})`);
    }
  }

  if (recentCatatan.length > 0) {
    lines.push('', '*Catatan Hari Ini:*');
    for (const c of recentCatatan.slice(0, 8)) {
      const tag = c.jenis === 'pelanggaran' ? 'Pelanggaran' : c.jenis === 'positif' ? 'Positif' : c.jenis === 'kesehatan' ? 'Kesehatan' : 'Kamar';
      lines.push(`- [${tag}] ${c.santriNama || c.kamarNama}: ${c.judul} (oleh ${c.dicatatOlehNama})`);
    }
  }

  return lines.join('\n');
}

export function validateSantriInput(input: {
  nama: string;
  nis: string;
  kamarId: string;
  asalKota: string;
  catatanRingkas: string;
}): string | null {
  const nama = input.nama.trim();
  if (nama.length < 2) return 'Nama santri minimal 2 huruf.';
  if (nama.length > FIELD_LIMITS.namaMax) return `Nama maksimal ${FIELD_LIMITS.namaMax} karakter.`;
  if (!input.kamarId || !FIELD_LIMITS.idPattern.test(input.kamarId)) {
    return 'Pilih kamar santri yang valid.';
  }
  if (input.nis.trim().length > FIELD_LIMITS.nisMax) {
    return `NIS maksimal ${FIELD_LIMITS.nisMax} karakter.`;
  }
  if (input.asalKota.trim().length > FIELD_LIMITS.asalKotaMax) {
    return `Asal kota maksimal ${FIELD_LIMITS.asalKotaMax} karakter.`;
  }
  if (input.catatanRingkas.trim().length > FIELD_LIMITS.catatanRingkasMax) {
    return `Catatan ringkas maksimal ${FIELD_LIMITS.catatanRingkasMax} karakter.`;
  }
  return null;
}

export function validateCatatanInput(input: {
  judul: string;
  deskripsi: string;
  poin: number;
}): string | null {
  const judul = input.judul.trim();
  if (judul.length < 2) return 'Judul catatan minimal 2 huruf.';
  if (judul.length > FIELD_LIMITS.judulMax) return `Judul maksimal ${FIELD_LIMITS.judulMax} karakter.`;
  if (input.deskripsi.trim().length > FIELD_LIMITS.deskripsiMax) {
    return `Keterangan maksimal ${FIELD_LIMITS.deskripsiMax} karakter.`;
  }
  if (!Number.isFinite(input.poin) || input.poin < -100 || input.poin > 100) {
    return 'Poin harus antara -100 sampai 100.';
  }
  return null;
}

export function validatePerizinanInput(input: {
  santriId: string;
  keperluan: string;
  penjemput: string;
}): string | null {
  if (!input.santriId || !FIELD_LIMITS.idPattern.test(input.santriId)) {
    return 'Pilih santri terlebih dahulu.';
  }
  const keperluan = input.keperluan.trim();
  if (keperluan.length < 2) return 'Keperluan izin minimal 2 huruf.';
  if (keperluan.length > FIELD_LIMITS.keperluanMax) {
    return `Keperluan maksimal ${FIELD_LIMITS.keperluanMax} karakter.`;
  }
  if (input.penjemput.trim().length > FIELD_LIMITS.penjemputMax) {
    return `Nama penjemput maksimal ${FIELD_LIMITS.penjemputMax} karakter.`;
  }
  return null;
}

export function computeSantriPointDeltasForCatatanEdit(
  oldCatatan: Pick<Catatan, 'jenis' | 'poin'>,
  newCatatan: Pick<Catatan, 'jenis' | 'poin'>,
): { deltaPositif: number; deltaPelanggaran: number } {
  const oldPos = oldCatatan.jenis === 'positif' ? Math.max(0, oldCatatan.poin) : 0;
  const oldPel = oldCatatan.jenis === 'pelanggaran' ? Math.max(0, oldCatatan.poin) : 0;
  const newPos = newCatatan.jenis === 'positif' ? Math.max(0, newCatatan.poin) : 0;
  const newPel = newCatatan.jenis === 'pelanggaran' ? Math.max(0, newCatatan.poin) : 0;
  return {
    deltaPositif: newPos - oldPos,
    deltaPelanggaran: newPel - oldPel,
  };
}

export function computeSantriPointDeltasForCatatanDelete(
  oldCatatan: Pick<Catatan, 'jenis' | 'poin'>,
): { deltaPositif: number; deltaPelanggaran: number } {
  return {
    deltaPositif: oldCatatan.jenis === 'positif' ? -Math.max(0, oldCatatan.poin) : 0,
    deltaPelanggaran: oldCatatan.jenis === 'pelanggaran' ? -Math.max(0, oldCatatan.poin) : 0,
  };
}

export function applyPointDelta<T extends Pick<Santri, 'poinPositif' | 'poinPelanggaran'>>(
  santri: T,
  deltaPositif: number,
  deltaPelanggaran: number,
): T {
  return {
    ...santri,
    poinPositif: Math.max(0, santri.poinPositif + deltaPositif),
    poinPelanggaran: Math.max(0, santri.poinPelanggaran + deltaPelanggaran),
  };
}

export function validatePondokTampilanInput(input: {
  namaPondok: string;
  subjudul: string;
  logoDataUrl: string;
}): string | null {
  const nama = input.namaPondok.trim();
  if (nama.length < 2) return 'Nama pondok minimal 2 huruf.';
  if (nama.length > FIELD_LIMITS.namaMax) return `Nama pondok maksimal ${FIELD_LIMITS.namaMax} karakter.`;
  if (input.subjudul.trim().length > FIELD_LIMITS.subjudulMax) {
    return `Subjudul maksimal ${FIELD_LIMITS.subjudulMax} karakter.`;
  }
  if (input.logoDataUrl) {
    if (input.logoDataUrl.length > FIELD_LIMITS.logoDataMax) {
      return 'Ukuran gambar logo terlalu besar. Pilih gambar yang lebih kecil.';
    }
    if (!/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(input.logoDataUrl)) {
      return 'Format gambar logo tidak didukung (gunakan PNG, JPG, atau WebP).';
    }
  }
  return null;
}
