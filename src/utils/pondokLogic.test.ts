import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPointDelta,
  buildKehadiranDocId,
  buildRekapCsv,
  buildWhatsappSummary,
  computeKamarHarianStats,
  computeSantriPointDeltasForCatatanDelete,
  computeSantriPointDeltasForCatatanEdit,
  computeSantriRekapRows,
  emailToDocId,
  getSantriStatusInKehadiran,
  markAllHadir,
  toggleSantriAttendance,
  validateCatatanInput,
  validatePerizinanInput,
  validatePondokTampilanInput,
  validateSantriInput,
} from './pondokLogic';
import type { Catatan, Kehadiran, Perizinan, Santri } from '../types';

const sampleSantri: Santri[] = [
  {
    id: 's1',
    nama: 'Ahmad Fauzi',
    nis: '2026001',
    kamarId: 'k1',
    kamarNama: 'Al-Fatih 1',
    asalKota: 'Gresik',
    status: 'aktif',
    poinPositif: 15,
    poinPelanggaran: 0,
    catatanRingkas: '',
    createdBy: 'u1',
  },
  {
    id: 's2',
    nama: 'Budi Santoso, Jr.',
    nis: '2026002',
    kamarId: 'k1',
    kamarNama: 'Al-Fatih 1',
    asalKota: 'Lamongan',
    status: 'sakit',
    poinPositif: 5,
    poinPelanggaran: 10,
    catatanRingkas: 'Istirahat UKS',
    createdBy: 'u1',
  },
  {
    id: 's3',
    nama: 'Zainal Abidin',
    nis: '2026003',
    kamarId: 'k2',
    kamarNama: 'An-Nur 2',
    asalKota: 'Tuban',
    status: 'aktif',
    poinPositif: 0,
    poinPelanggaran: 0,
    catatanRingkas: '',
    createdBy: 'u1',
  },
];

test('emailToDocId normalizes emails safely for Firestore document IDs', () => {
  assert.equal(emailToDocId('Wildan.Anshari57@gmail.com '), 'wildan_anshari57_gmail_com');
  assert.match(emailToDocId('ustadz+kamar1@pondok.id'), /^[a-z0-9_-]+$/);
});

test('toggleSantriAttendance moves santri cleanly across hadir, izin, and alpa', () => {
  let state = { hadirIds: ['s1'], izinIds: ['s2'], alpaIds: [] as string[] };
  state = toggleSantriAttendance(state, 's1', 'alpa');
  assert.deepEqual(state.hadirIds, []);
  assert.deepEqual(state.alpaIds, ['s1']);
  assert.equal(getSantriStatusInKehadiran(state, 's1'), 'alpa');

  state = toggleSantriAttendance(state, 's1', 'hadir');
  assert.deepEqual(state.hadirIds, ['s1']);
  assert.deepEqual(state.alpaIds, []);
});

test('markAllHadir marks aktif santri as hadir and sakit/pulang as izin', () => {
  const res = markAllHadir(sampleSantri.filter((s) => s.kamarId === 'k1'));
  assert.deepEqual(res.hadirIds, ['s1']);
  assert.deepEqual(res.izinIds, ['s2']);
  assert.deepEqual(res.alpaIds, []);
});

test('computeKamarHarianStats calculates room attendance and active permissions accurately', () => {
  const kehadiran: Kehadiran = {
    id: buildKehadiranDocId('k1', '2026-12-15', 'subuh'),
    kamarId: 'k1',
    tanggal: '2026-12-15',
    sesi: 'subuh',
    hadirIds: ['s1'],
    izinIds: ['s2'],
    alpaIds: [],
    dicatatOlehNama: 'Ust. Wildan',
    dicatatOlehUid: 'u1',
  };
  const perizinan: Perizinan[] = [
    {
      id: 'p1',
      santriId: 's1',
      santriNama: 'Ahmad Fauzi',
      kamarId: 'k1',
      kamarNama: 'Al-Fatih 1',
      keperluan: 'Periksa gigi',
      penjemput: 'Ayah Kandung',
      waktuKeluar: '08:00',
      estimasiKembali: '12:00',
      waktuKembali: '',
      status: 'keluar',
      dicatatOlehNama: 'Ust. Wildan',
      dicatatOlehUid: 'u1',
      dikembalikanOlehNama: '',
    },
  ];
  const catatan: Catatan[] = [
    {
      id: 'c1',
      santriId: 's1',
      santriNama: 'Ahmad Fauzi',
      kamarId: 'k1',
      kamarNama: 'Al-Fatih 1',
      jenis: 'positif',
      judul: 'Muadzin Subuh',
      deskripsi: 'Datang awal ke musholla',
      poin: 5,
      tanggal: '2026-12-15',
      dicatatOlehNama: 'Ust. Wildan',
      dicatatOlehUid: 'u1',
    },
  ];

  const stats = computeKamarHarianStats({
    santriList: sampleSantri,
    kehadiran,
    perizinanList: perizinan,
    catatanList: catatan,
    kamarId: 'k1',
    tanggal: '2026-12-15',
  });

  assert.equal(stats.totalSantri, 2);
  assert.equal(stats.hadirCount, 1);
  assert.equal(stats.izinCount, 1);
  assert.equal(stats.alpaCount, 0);
  assert.equal(stats.belumCount, 0);
  assert.equal(stats.izinKeluarAktif, 1);
  assert.equal(stats.catatanHariIni, 1);
});

test('CSV export properly escapes commas and builds WhatsApp summary', () => {
  const rows = computeSantriRekapRows({
    santriList: sampleSantri.slice(0, 2),
    kehadiranList: [
      {
        id: 'k1__2026-12-15__subuh',
        kamarId: 'k1',
        tanggal: '2026-12-15',
        sesi: 'subuh',
        hadirIds: ['s1'],
        izinIds: ['s2'],
        alpaIds: [],
        dicatatOlehNama: 'Ust. Wildan',
        dicatatOlehUid: 'u1',
      },
    ],
    catatanList: [],
    perizinanList: [],
    tanggal: '2026-12-15',
  });

  const csv = buildRekapCsv(rows, '2026-12-15');
  assert.ok(csv.includes('"Budi Santoso, Jr."'));
  assert.ok(csv.includes('2026-12-15,2026001,Ahmad Fauzi,Al-Fatih 1,aktif,1,0,0,100,15,0,0'));

  const wa = buildWhatsappSummary({
    kamarNama: 'Al-Fatih 1',
    tanggal: '2026-12-15',
    stats: {
      totalSantri: 2,
      hadirCount: 1,
      izinCount: 1,
      alpaCount: 0,
      belumCount: 0,
      izinKeluarAktif: 0,
      catatanHariIni: 0,
    },
    pendingIzin: [],
    recentCatatan: [],
  });
  assert.ok(wa.includes('LAPORAN HARIAN PONDOK — Al-Fatih 1'));
  assert.ok(wa.includes('15 Des 2026'));
});

test('input validators reject empty or oversized values', () => {
  assert.ok(validateSantriInput({
    nama: 'A',
    nis: '123',
    kamarId: 'k1',
    asalKota: 'Solo',
    catatanRingkas: '',
  }));
  assert.equal(
    validateSantriInput({
      nama: 'Ahmad Fauzi',
      nis: '123',
      kamarId: 'k1',
      asalKota: 'Solo',
      catatanRingkas: '',
    }),
    null,
  );
  assert.ok(validateCatatanInput({ judul: 'x', deskripsi: '', poin: 5 }));
  assert.ok(validateCatatanInput({ judul: 'Valid', deskripsi: '', poin: 500 }));
  assert.ok(validatePerizinanInput({ santriId: 's1', keperluan: 'a', penjemput: '' }));
});

test('catatan edit and delete point deltas adjust santri points safely', () => {
  // Change positif 10 -> pelanggaran 5
  const editDelta = computeSantriPointDeltasForCatatanEdit(
    { jenis: 'positif', poin: 10 },
    { jenis: 'pelanggaran', poin: 5 },
  );
  assert.equal(editDelta.deltaPositif, -10);
  assert.equal(editDelta.deltaPelanggaran, 5);

  const updatedSantri = applyPointDelta(
    { poinPositif: 15, poinPelanggaran: 0 },
    editDelta.deltaPositif,
    editDelta.deltaPelanggaran,
  );
  assert.equal(updatedSantri.poinPositif, 5);
  assert.equal(updatedSantri.poinPelanggaran, 5);

  // Delete pelanggaran 20 clamped at 0
  const delDelta = computeSantriPointDeltasForCatatanDelete({ jenis: 'pelanggaran', poin: 20 });
  const afterDelete = applyPointDelta(updatedSantri, delDelta.deltaPositif, delDelta.deltaPelanggaran);
  assert.equal(afterDelete.poinPelanggaran, 0);
});

test('validatePondokTampilanInput validates name and logo data URI format', () => {
  assert.ok(validatePondokTampilanInput({ namaPondok: 'A', subjudul: '', logoDataUrl: '' }));
  assert.ok(
    validatePondokTampilanInput({
      namaPondok: 'Ponpes Darul Hikmah',
      subjudul: 'Mandiri & Berakhlak',
      logoDataUrl: 'https://evil.example.com/logo.png',
    }),
  );
  assert.equal(
    validatePondokTampilanInput({
      namaPondok: 'Ponpes Darul Hikmah',
      subjudul: 'Mandiri & Berakhlak',
      logoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    }),
    null,
  );
});

