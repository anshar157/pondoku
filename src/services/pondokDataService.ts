import {
  collection,
  deleteDoc,
  doc,
  documentId,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { createDemoSeedData } from '../data/demoSeed';
import {
  Catatan,
  DEFAULT_PONDOK_TAMPILAN,
  FIELD_LIMITS,
  Kamar,
  Kehadiran,
  PengurusAkses,
  Perizinan,
  PondokTampilan,
  Santri,
  SesiKehadiran,
} from '../types';
import {
  applyPointDelta,
  buildKehadiranDocId,
  computeSantriPointDeltasForCatatanDelete,
  computeSantriPointDeltasForCatatanEdit,
  emailToDocId,
  slugifyId,
} from '../utils/pondokLogic';

export function subscribePengurusList(
  onData: (items: PengurusAkses[]) => void,
): () => void {
  const path = 'pengurus_akses';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PengurusAkses);
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeKamarList(
  isAdmin: boolean,
  allowedKamarIds: string[],
  onData: (items: Kamar[]) => void,
): () => void {
  const path = 'kamar';
  if (!isAdmin && allowedKamarIds.length === 0) {
    onData([]);
    return () => {};
  }
  const q = isAdmin
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where(documentId(), 'in', allowedKamarIds.slice(0, 10)), limit(50));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Kamar);
      items.sort((a, b) => a.nama.localeCompare(b.nama));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeSantriList(
  isAdmin: boolean,
  allowedKamarIds: string[],
  onData: (items: Santri[]) => void,
): () => void {
  const path = 'santri';
  if (!isAdmin && allowedKamarIds.length === 0) {
    onData([]);
    return () => {};
  }
  const q = isAdmin
    ? query(collection(db, path), limit(250))
    : query(collection(db, path), where('kamarId', 'in', allowedKamarIds.slice(0, 10)), limit(250));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Santri);
      items.sort((a, b) => a.nama.localeCompare(b.nama));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeKehadiranList(
  isAdmin: boolean,
  allowedKamarIds: string[],
  onData: (items: Kehadiran[], hasPendingWrites: boolean) => void,
): () => void {
  const path = 'kehadiran';
  if (!isAdmin && allowedKamarIds.length === 0) {
    onData([], false);
    return () => {};
  }
  const q = isAdmin
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('kamarId', 'in', allowedKamarIds.slice(0, 10)), limit(200));

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Kehadiran);
      onData(items, snap.metadata.hasPendingWrites);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeCatatanList(
  isAdmin: boolean,
  allowedKamarIds: string[],
  onData: (items: Catatan[], hasPendingWrites: boolean) => void,
): () => void {
  const path = 'catatan';
  if (!isAdmin && allowedKamarIds.length === 0) {
    onData([], false);
    return () => {};
  }
  const q = isAdmin
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('kamarId', 'in', allowedKamarIds.slice(0, 10)), limit(200));

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Catatan);
      items.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      onData(items, snap.metadata.hasPendingWrites);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribePerizinanList(
  isAdmin: boolean,
  allowedKamarIds: string[],
  onData: (items: Perizinan[], hasPendingWrites: boolean) => void,
): () => void {
  const path = 'perizinan';
  if (!isAdmin && allowedKamarIds.length === 0) {
    onData([], false);
    return () => {};
  }
  const q = isAdmin
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('kamarId', 'in', allowedKamarIds.slice(0, 10)), limit(200));

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Perizinan);
      items.sort((a, b) => b.waktuKeluar.localeCompare(a.waktuKeluar));
      onData(items, snap.metadata.hasPendingWrites);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function savePengurusAkses(input: {
  email: string;
  nama: string;
  peran: 'admin' | 'pengurus';
  kamarIds: string[];
  aktif: boolean;
  isExisting: boolean;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const cleanEmail = input.email.trim().toLowerCase().slice(0, FIELD_LIMITS.emailMax);
  const docId = emailToDocId(cleanEmail);
  const path = `pengurus_akses/${docId}`;
  try {
    if (input.isExisting) {
      await updateDoc(doc(db, 'pengurus_akses', docId), {
        nama: input.nama.trim().slice(0, FIELD_LIMITS.namaMax),
        peran: input.peran,
        kamarIds: input.kamarIds.slice(0, 10),
        aktif: input.aktif,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'pengurus_akses', docId), {
        email: cleanEmail,
        nama: input.nama.trim().slice(0, FIELD_LIMITS.namaMax),
        peran: input.peran,
        kamarIds: input.kamarIds.slice(0, 10),
        aktif: input.aktif,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, input.isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deletePengurusAkses(docId: string) {
  const path = `pengurus_akses/${docId}`;
  try {
    await deleteDoc(doc(db, 'pengurus_akses', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveKamar(input: {
  id?: string;
  nama: string;
  asrama: string;
  kapasitas: number;
  waliKamarNama: string;
}) {
  const isEdit = Boolean(input.id);
  const docId = input.id || slugifyId('kamar', input.nama);
  const path = `kamar/${docId}`;
  try {
    if (isEdit) {
      await updateDoc(doc(db, 'kamar', docId), {
        nama: input.nama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
        asrama: input.asrama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
        kapasitas: Math.max(1, Math.min(100, Math.round(input.kapasitas))),
        waliKamarNama: input.waliKamarNama.trim().slice(0, FIELD_LIMITS.namaMax),
        aktif: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'kamar', docId), {
        nama: input.nama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
        asrama: input.asrama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
        kapasitas: Math.max(1, Math.min(100, Math.round(input.kapasitas))),
        waliKamarNama: input.waliKamarNama.trim().slice(0, FIELD_LIMITS.namaMax),
        aktif: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveSantri(input: {
  id?: string;
  nama: string;
  nis: string;
  kamarId: string;
  kamarNama: string;
  asalKota: string;
  status: Santri['status'];
  catatanRingkas: string;
  isAdmin: boolean;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const isEdit = Boolean(input.id);
  const docId = input.id || slugifyId('santri', input.nama);
  const path = `santri/${docId}`;

  try {
    if (isEdit) {
      const payload: Record<string, unknown> = {
        nama: input.nama.trim().slice(0, FIELD_LIMITS.namaMax),
        nis: input.nis.trim().slice(0, FIELD_LIMITS.nisMax),
        asalKota: input.asalKota.trim().slice(0, FIELD_LIMITS.asalKotaMax),
        status: input.status,
        catatanRingkas: input.catatanRingkas.trim().slice(0, FIELD_LIMITS.catatanRingkasMax),
        updatedAt: serverTimestamp(),
      };
      if (input.isAdmin) {
        payload.kamarId = input.kamarId;
        payload.kamarNama = input.kamarNama.trim().slice(0, FIELD_LIMITS.kamarNamaMax);
      }
      await updateDoc(doc(db, 'santri', docId), payload);
    } else {
      await setDoc(doc(db, 'santri', docId), {
        nama: input.nama.trim().slice(0, FIELD_LIMITS.namaMax),
        nis: input.nis.trim().slice(0, FIELD_LIMITS.nisMax),
        kamarId: input.kamarId,
        kamarNama: input.kamarNama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
        asalKota: input.asalKota.trim().slice(0, FIELD_LIMITS.asalKotaMax),
        status: input.status,
        poinPositif: 0,
        poinPelanggaran: 0,
        catatanRingkas: input.catatanRingkas.trim().slice(0, FIELD_LIMITS.catatanRingkasMax),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveKehadiranSession(input: {
  kamarId: string;
  tanggal: string;
  sesi: SesiKehadiran;
  hadirIds: string[];
  izinIds: string[];
  alpaIds: string[];
  dicatatOlehNama: string;
  isExisting: boolean;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const docId = buildKehadiranDocId(input.kamarId, input.tanggal, input.sesi);
  const path = `kehadiran/${docId}`;
  try {
    if (input.isExisting) {
      await updateDoc(doc(db, 'kehadiran', docId), {
        hadirIds: input.hadirIds.slice(0, 60),
        izinIds: input.izinIds.slice(0, 60),
        alpaIds: input.alpaIds.slice(0, 60),
        dicatatOlehNama: input.dicatatOlehNama.trim().slice(0, FIELD_LIMITS.namaMax),
        dicatatOlehUid: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'kehadiran', docId), {
        kamarId: input.kamarId,
        tanggal: input.tanggal,
        sesi: input.sesi,
        hadirIds: input.hadirIds.slice(0, 60),
        izinIds: input.izinIds.slice(0, 60),
        alpaIds: input.alpaIds.slice(0, 60),
        dicatatOlehNama: input.dicatatOlehNama.trim().slice(0, FIELD_LIMITS.namaMax),
        dicatatOlehUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, input.isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function addCatatanRecord(input: {
  santriId: string;
  santriNama: string;
  kamarId: string;
  kamarNama: string;
  jenis: Catatan['jenis'];
  judul: string;
  deskripsi: string;
  poin: number;
  tanggal: string;
  dicatatOlehNama: string;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const docId = slugifyId('catatan', input.judul);
  const path = `catatan/${docId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'catatan', docId), {
      santriId: input.santriId,
      santriNama: input.santriNama.trim().slice(0, FIELD_LIMITS.namaMax),
      kamarId: input.kamarId,
      kamarNama: input.kamarNama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
      jenis: input.jenis,
      judul: input.judul.trim().slice(0, FIELD_LIMITS.judulMax),
      deskripsi: input.deskripsi.trim().slice(0, FIELD_LIMITS.deskripsiMax),
      poin: Math.max(-100, Math.min(100, Math.round(input.poin))),
      tanggal: input.tanggal,
      dicatatOlehNama: input.dicatatOlehNama.trim().slice(0, FIELD_LIMITS.namaMax),
      dicatatOlehUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.santriId && input.poin > 0) {
      if (input.jenis === 'positif') {
        batch.update(doc(db, 'santri', input.santriId), {
          poinPositif: increment(input.poin),
          updatedAt: serverTimestamp(),
        });
      } else if (input.jenis === 'pelanggaran') {
        batch.update(doc(db, 'santri', input.santriId), {
          poinPelanggaran: increment(input.poin),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addPerizinanRecord(input: {
  santriId: string;
  santriNama: string;
  kamarId: string;
  kamarNama: string;
  keperluan: string;
  penjemput: string;
  waktuKeluar: string;
  estimasiKembali: string;
  dicatatOlehNama: string;
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const docId = slugifyId('izin', input.santriNama);
  const path = `perizinan/${docId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'perizinan', docId), {
      santriId: input.santriId,
      santriNama: input.santriNama.trim().slice(0, FIELD_LIMITS.namaMax),
      kamarId: input.kamarId,
      kamarNama: input.kamarNama.trim().slice(0, FIELD_LIMITS.kamarNamaMax),
      keperluan: input.keperluan.trim().slice(0, FIELD_LIMITS.keperluanMax),
      penjemput: input.penjemput.trim().slice(0, FIELD_LIMITS.penjemputMax),
      waktuKeluar: input.waktuKeluar.slice(0, FIELD_LIMITS.waktuMax),
      estimasiKembali: input.estimasiKembali.slice(0, FIELD_LIMITS.waktuMax),
      waktuKembali: '',
      status: 'keluar',
      dicatatOlehNama: input.dicatatOlehNama.trim().slice(0, FIELD_LIMITS.namaMax),
      dicatatOlehUid: uid,
      dikembalikanOlehNama: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'santri', input.santriId), {
      status: 'pulang',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markPerizinanKembali(input: {
  izinId: string;
  santriId: string;
  waktuKembali: string;
  dikembalikanOlehNama: string;
}) {
  const path = `perizinan/${input.izinId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'perizinan', input.izinId), {
      status: 'kembali',
      waktuKembali: input.waktuKembali.slice(0, FIELD_LIMITS.waktuMax),
      dikembalikanOlehNama: input.dikembalikanOlehNama.trim().slice(0, FIELD_LIMITS.namaMax),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'santri', input.santriId), {
      status: 'aktif',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function seedPondokContoh(pengurusNama: string) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const seed = createDemoSeedData(pengurusNama, uid);

  try {
    const batch = writeBatch(db);
    for (const kamar of seed.kamarList) {
      batch.set(doc(db, 'kamar', kamar.id), {
        nama: kamar.nama,
        asrama: kamar.asrama,
        kapasitas: kamar.kapasitas,
        waliKamarNama: kamar.waliKamarNama,
        aktif: kamar.aktif,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const santri of seed.santriList) {
      batch.set(doc(db, 'santri', santri.id), {
        nama: santri.nama,
        nis: santri.nis,
        kamarId: santri.kamarId,
        kamarNama: santri.kamarNama,
        asalKota: santri.asalKota,
        status: santri.status,
        poinPositif: santri.poinPositif,
        poinPelanggaran: santri.poinPelanggaran,
        catatanRingkas: santri.catatanRingkas,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const hadir of seed.kehadiranList) {
      batch.set(doc(db, 'kehadiran', hadir.id), {
        kamarId: hadir.kamarId,
        tanggal: hadir.tanggal,
        sesi: hadir.sesi,
        hadirIds: hadir.hadirIds,
        izinIds: hadir.izinIds,
        alpaIds: hadir.alpaIds,
        dicatatOlehNama: hadir.dicatatOlehNama,
        dicatatOlehUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const cat of seed.catatanList) {
      batch.set(doc(db, 'catatan', cat.id), {
        santriId: cat.santriId,
        santriNama: cat.santriNama,
        kamarId: cat.kamarId,
        kamarNama: cat.kamarNama,
        jenis: cat.jenis,
        judul: cat.judul,
        deskripsi: cat.deskripsi,
        poin: cat.poin,
        tanggal: cat.tanggal,
        dicatatOlehNama: cat.dicatatOlehNama,
        dicatatOlehUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const izin of seed.perizinanList) {
      batch.set(doc(db, 'perizinan', izin.id), {
        santriId: izin.santriId,
        santriNama: izin.santriNama,
        kamarId: izin.kamarId,
        kamarNama: izin.kamarNama,
        keperluan: izin.keperluan,
        penjemput: izin.penjemput,
        waktuKeluar: izin.waktuKeluar,
        estimasiKembali: izin.estimasiKembali,
        waktuKembali: izin.waktuKembali,
        status: izin.status,
        dicatatOlehNama: izin.dicatatOlehNama,
        dicatatOlehUid: uid,
        dikembalikanOlehNama: izin.dikembalikanOlehNama,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_pondok_contoh');
  }
}

export function subscribePondokTampilan(
  onData: (tampilan: PondokTampilan) => void,
): () => void {
  const path = 'pondok_tampilan/utama';
  return onSnapshot(
    doc(db, 'pondok_tampilan', 'utama'),
    (snap) => {
      if (snap.exists()) {
        onData({ id: snap.id, ...snap.data() } as PondokTampilan);
      } else {
        onData(DEFAULT_PONDOK_TAMPILAN);
      }
    },
    (err) => handleFirestoreError(err, OperationType.GET, path),
  );
}

export async function savePondokTampilan(
  input: Omit<PondokTampilan, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  isExisting: boolean,
) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sesi login tidak ditemukan.');
  const path = 'pondok_tampilan/utama';
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'pondok_tampilan', 'utama'), {
        namaPondok: input.namaPondok.trim().slice(0, FIELD_LIMITS.namaMax),
        subjudul: input.subjudul.trim().slice(0, FIELD_LIMITS.subjudulMax),
        logoDataUrl: input.logoDataUrl.slice(0, FIELD_LIMITS.logoDataMax),
        ikonPreset: input.ikonPreset,
        temaLatar: input.temaLatar,
        warnaAksen: input.warnaAksen,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'pondok_tampilan', 'utama'), {
        namaPondok: input.namaPondok.trim().slice(0, FIELD_LIMITS.namaMax),
        subjudul: input.subjudul.trim().slice(0, FIELD_LIMITS.subjudulMax),
        logoDataUrl: input.logoDataUrl.slice(0, FIELD_LIMITS.logoDataMax),
        ikonPreset: input.ikonPreset,
        temaLatar: input.temaLatar,
        warnaAksen: input.warnaAksen,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSantriRecord(santriId: string) {
  const path = `santri/${santriId}`;
  try {
    await deleteDoc(doc(db, 'santri', santriId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateCatatanRecord(input: {
  oldCatatan: Catatan;
  santri?: Santri;
  jenis: Catatan['jenis'];
  judul: string;
  deskripsi: string;
  poin: number;
  tanggal: string;
}) {
  const path = `catatan/${input.oldCatatan.id}`;
  const cleanPoin =
    input.jenis === 'kesehatan' || input.jenis === 'kamar'
      ? 0
      : Math.max(0, Math.min(100, Math.round(input.poin)));

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'catatan', input.oldCatatan.id), {
      jenis: input.jenis,
      judul: input.judul.trim().slice(0, FIELD_LIMITS.judulMax),
      deskripsi: input.deskripsi.trim().slice(0, FIELD_LIMITS.deskripsiMax),
      poin: cleanPoin,
      tanggal: input.tanggal,
      updatedAt: serverTimestamp(),
    });

    if (input.oldCatatan.santriId && input.santri) {
      const { deltaPositif, deltaPelanggaran } = computeSantriPointDeltasForCatatanEdit(
        input.oldCatatan,
        { jenis: input.jenis, poin: cleanPoin },
      );
      if (deltaPositif !== 0 || deltaPelanggaran !== 0) {
        const nextPoints = applyPointDelta(input.santri, deltaPositif, deltaPelanggaran);
        batch.update(doc(db, 'santri', input.santri.id), {
          poinPositif: nextPoints.poinPositif,
          poinPelanggaran: nextPoints.poinPelanggaran,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCatatanRecord(catatan: Catatan, santri?: Santri) {
  const path = `catatan/${catatan.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'catatan', catatan.id));

    if (catatan.santriId && santri) {
      const { deltaPositif, deltaPelanggaran } = computeSantriPointDeltasForCatatanDelete(catatan);
      if (deltaPositif !== 0 || deltaPelanggaran !== 0) {
        const nextPoints = applyPointDelta(santri, deltaPositif, deltaPelanggaran);
        batch.update(doc(db, 'santri', santri.id), {
          poinPositif: nextPoints.poinPositif,
          poinPelanggaran: nextPoints.poinPelanggaran,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updatePerizinanRecord(input: {
  izinId: string;
  santriId: string;
  keperluan: string;
  penjemput: string;
  waktuKeluar: string;
  estimasiKembali: string;
  status: Perizinan['status'];
  waktuKembali: string;
  dikembalikanOlehNama: string;
}) {
  const path = `perizinan/${input.izinId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'perizinan', input.izinId), {
      keperluan: input.keperluan.trim().slice(0, FIELD_LIMITS.keperluanMax),
      penjemput: input.penjemput.trim().slice(0, FIELD_LIMITS.penjemputMax),
      waktuKeluar: input.waktuKeluar.slice(0, FIELD_LIMITS.waktuMax),
      estimasiKembali: input.estimasiKembali.slice(0, FIELD_LIMITS.waktuMax),
      status: input.status,
      waktuKembali: input.status === 'kembali' ? input.waktuKembali.slice(0, FIELD_LIMITS.waktuMax) : '',
      dikembalikanOlehNama:
        input.status === 'kembali'
          ? input.dikembalikanOlehNama.trim().slice(0, FIELD_LIMITS.namaMax)
          : '',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'santri', input.santriId), {
      status: input.status === 'kembali' ? 'aktif' : 'pulang',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePerizinanRecord(izin: Perizinan, santri?: Santri) {
  const path = `perizinan/${izin.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'perizinan', izin.id));
    if (santri && izin.status !== 'kembali' && santri.status === 'pulang') {
      batch.update(doc(db, 'santri', santri.id), {
        status: 'aktif',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

