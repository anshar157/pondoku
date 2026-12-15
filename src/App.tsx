import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  CloudOff,
  LogOut,
  RefreshCw,
  Users,
  Wifi,
} from 'lucide-react';
import { AccessDeniedScreen } from './components/AccessDeniedScreen';
import { CatatanView } from './components/CatatanView';
import { LoginScreen } from './components/LoginScreen';
import { PatroliView } from './components/PatroliView';
import { PondokLogo } from './components/PondokLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RekapView } from './components/RekapView';
import { SantriActionSheet } from './components/SantriActionSheet';
import { SantriBackground } from './components/SantriBackground';
import { SantriView } from './components/SantriView';
import { createDemoSeedData } from './data/demoSeed';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  addCatatanRecord,
  addPerizinanRecord,
  deleteCatatanRecord,
  deletePengurusAkses,
  deletePerizinanRecord,
  deleteSantriRecord,
  markPerizinanKembali,
  saveKamar,
  saveKehadiranSession,
  savePengurusAkses,
  savePondokTampilan,
  saveSantri,
  seedPondokContoh,
  subscribeCatatanList,
  subscribeKamarList,
  subscribeKehadiranList,
  subscribePengurusList,
  subscribePerizinanList,
  subscribePondokTampilan,
  subscribeSantriList,
  updateCatatanRecord,
  updatePerizinanRecord,
} from './services/pondokDataService';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  Catatan,
  DEFAULT_PONDOK_TAMPILAN,
  JenisCatatan,
  Kamar,
  Kehadiran,
  PengurusAkses,
  Perizinan,
  PondokTampilan,
  Santri,
  SesiKehadiran,
} from './types';
import {
  applyPointDelta,
  buildKehadiranDocId,
  computeSantriPointDeltasForCatatanDelete,
  computeSantriPointDeltasForCatatanEdit,
  emailToDocId,
  slugifyId,
} from './utils/pondokLogic';
import { ACCENT_THEMES, TEMA_LATAR_INFO } from './utils/themeTokens';

type ActiveTab = 'patroli' | 'santri' | 'catatan' | 'rekap';

export default function App() {
  const isOnline = useOnlineStatus();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [aksesLoading, setAksesLoading] = useState(false);
  const [myAkses, setMyAkses] = useState<PengurusAkses | null>(null);
  const [aksesChecked, setAksesChecked] = useState(false);

  // Demo mode (local sandbox via ?demo=1 or explicit button)
  const [isDemoMode, setIsDemoMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') === '1' || params.get('autostart') === '1';
  });

  // Live / Demo Data State
  const [kamarList, setKamarList] = useState<Kamar[]>([]);
  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [kehadiranList, setKehadiranList] = useState<Kehadiran[]>([]);
  const [catatanList, setCatatanList] = useState<Catatan[]>([]);
  const [perizinanList, setPerizinanList] = useState<Perizinan[]>([]);
  const [pengurusList, setPengurusList] = useState<PengurusAkses[]>([]);
  const [tampilan, setTampilan] = useState<PondokTampilan>(DEFAULT_PONDOK_TAMPILAN);
  const [pendingSync, setPendingSync] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('patroli');
  const [selectedKamarId, setSelectedKamarId] = useState<string>('');
  const [sheetSantri, setSheetSantri] = useState<Santri | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  // Sync Tailwind dark mode & document title with active PondokTampilan
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tampilan.temaLatar === 'malam');
    document.title = tampilan.namaPondok || DEFAULT_PONDOK_TAMPILAN.namaPondok;
  }, [tampilan.temaLatar, tampilan.namaPondok]);

  // Reset scroll position when switching primary navigation tabs
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setMyAkses(null);
        setAksesChecked(false);
      }
    });
    return unsub;
  }, []);

  // Load Demo Data when in Demo Mode
  useEffect(() => {
    if (!isDemoMode) return;
    const seed = createDemoSeedData();
    setKamarList(seed.kamarList);
    setSantriList(seed.santriList);
    setKehadiranList(seed.kehadiranList);
    setCatatanList(seed.catatanList);
    setPerizinanList(seed.perizinanList);
    setPengurusList(seed.pengurusList);
    setTampilan(DEFAULT_PONDOK_TAMPILAN);
    setSelectedKamarId(seed.kamarList[0]?.id || '');
  }, [isDemoMode]);

  // Check Pengurus Whitelist Doc for authenticated Google user
  useEffect(() => {
    if (isDemoMode || !authReady || !user || !user.email || !user.emailVerified) {
      return;
    }
    const docId = emailToDocId(user.email);
    const path = `pengurus_akses/${docId}`;
    setAksesLoading(true);
    const unsub = onSnapshot(
      doc(db, 'pengurus_akses', docId),
      (snap) => {
        if (snap.exists()) {
          setMyAkses({ id: snap.id, ...snap.data() } as PengurusAkses);
        } else {
          setMyAkses(null);
        }
        setAksesChecked(true);
        setAksesLoading(false);
      },
      (err) => {
        setAksesChecked(true);
        setAksesLoading(false);
        handleFirestoreError(err, OperationType.GET, path);
      },
    );
    return unsub;
  }, [isDemoMode, authReady, user]);

  const isBootstrapAdmin =
    !isDemoMode &&
    Boolean(
      user?.emailVerified &&
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),
    );

  const isAdmin = isDemoMode
    ? true
    : Boolean(isBootstrapAdmin || (myAkses?.aktif && myAkses.peran === 'admin'));

  const isAuthorizedPengurus = isDemoMode
    ? true
    : Boolean(
        isBootstrapAdmin ||
          (myAkses?.aktif && (myAkses.peran === 'pengurus' || myAkses.peran === 'admin')),
      );

  const allowedKamarIds = useMemo(
    () => (myAkses?.kamarIds || []).slice(0, 10),
    [myAkses],
  );

  // Subscribe to authorized Firestore collections
  useEffect(() => {
    if (isDemoMode || !authReady || !user || !isAuthorizedPengurus) return;

    const pendingFlags = { hadir: false, cat: false, izin: false };
    const updatePending = () =>
      setPendingSync(pendingFlags.hadir || pendingFlags.cat || pendingFlags.izin);

    const unsubs: (() => void)[] = [];
    unsubs.push(subscribePondokTampilan(setTampilan));
    unsubs.push(
      subscribeKamarList(isAdmin, allowedKamarIds, (items) => {
        setKamarList(items);
        setSelectedKamarId((curr) =>
          curr && items.some((k) => k.id === curr) ? curr : items[0]?.id || '',
        );
      }),
    );
    unsubs.push(subscribeSantriList(isAdmin, allowedKamarIds, setSantriList));
    unsubs.push(
      subscribeKehadiranList(isAdmin, allowedKamarIds, (items, p) => {
        setKehadiranList(items);
        pendingFlags.hadir = p;
        updatePending();
      }),
    );
    unsubs.push(
      subscribeCatatanList(isAdmin, allowedKamarIds, (items, p) => {
        setCatatanList(items);
        pendingFlags.cat = p;
        updatePending();
      }),
    );
    unsubs.push(
      subscribePerizinanList(isAdmin, allowedKamarIds, (items, p) => {
        setPerizinanList(items);
        pendingFlags.izin = p;
        updatePending();
      }),
    );
    if (isAdmin) {
      unsubs.push(subscribePengurusList(setPengurusList));
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isDemoMode, authReady, user, isAuthorizedPengurus, isAdmin, allowedKamarIds]);

  const pengurusNama = isDemoMode
    ? 'Ust. Ahmad Fauzan'
    : myAkses?.nama || user?.displayName || user?.email || 'Pengurus';

  const temaInfo = TEMA_LATAR_INFO[tampilan.temaLatar] || TEMA_LATAR_INFO.zamrud;
  const accent = ACCENT_THEMES[tampilan.warnaAksen] || ACCENT_THEMES.emerald;

  const handleGoogleLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsDemoMode(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login Google dibatalkan atau gagal.';
      setLoginError(
        msg.includes('popup-closed')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : 'Gagal masuk dengan Google. Pastikan koneksi aktif dan pop-up diizinkan.',
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      return;
    }
    await signOut(auth);
  };

  // Unified Action Handlers (Live Firestore OR Demo Sandbox)
  const handleSaveKehadiran = async (input: {
    kamarId: string;
    tanggal: string;
    sesi: SesiKehadiran;
    hadirIds: string[];
    izinIds: string[];
    alpaIds: string[];
    isExisting: boolean;
  }) => {
    if (isDemoMode) {
      const docId = buildKehadiranDocId(input.kamarId, input.tanggal, input.sesi);
      setKehadiranList((prev) => {
        const nextItem: Kehadiran = {
          id: docId,
          kamarId: input.kamarId,
          tanggal: input.tanggal,
          sesi: input.sesi,
          hadirIds: input.hadirIds,
          izinIds: input.izinIds,
          alpaIds: input.alpaIds,
          dicatatOlehNama: pengurusNama,
          dicatatOlehUid: 'demo-uid',
        };
        const exists = prev.some((k) => k.id === docId);
        return exists ? prev.map((k) => (k.id === docId ? nextItem : k)) : [nextItem, ...prev];
      });
      showToast('Absensi sesi tersimpan.');
      return;
    }

    await saveKehadiranSession({
      ...input,
      dicatatOlehNama: pengurusNama,
    });
    showToast(
      isOnline
        ? 'Absensi sesi tersimpan & tersinkron.'
        : 'Tersimpan di HP. Otomatis sinkron saat sinyal aktif.',
    );
  };

  const handleCreateSantri = async (input: {
    nama: string;
    nis: string;
    kamarId: string;
    kamarNama: string;
    asalKota: string;
    status: Santri['status'];
    catatanRingkas: string;
  }) => {
    if (isDemoMode) {
      const newSantri: Santri = {
        id: slugifyId('santri', input.nama),
        ...input,
        poinPositif: 0,
        poinPelanggaran: 0,
        createdBy: 'demo-uid',
      };
      setSantriList((prev) => [...prev, newSantri].sort((a, b) => a.nama.localeCompare(b.nama)));
      showToast(`Santri ${input.nama} ditambahkan.`);
      return;
    }

    await saveSantri({ ...input, isAdmin });
    showToast(
      isOnline
        ? `Santri ${input.nama} tersimpan.`
        : 'Data santri disimpan sementara di HP.',
    );
  };

  const handleUpdateSantri = async (input: {
    id: string;
    nama: string;
    nis: string;
    kamarId: string;
    kamarNama: string;
    asalKota: string;
    status: Santri['status'];
    catatanRingkas: string;
  }) => {
    if (isDemoMode) {
      setSantriList((prev) =>
        prev.map((s) => (s.id === input.id ? { ...s, ...input } : s)),
      );
      showToast(`Data ${input.nama} diperbarui.`);
      return;
    }
    await saveSantri({ ...input, isAdmin });
    showToast(`Data ${input.nama} diperbarui.`);
  };

  const handleDeleteSantri = async (santri: Santri) => {
    if (isDemoMode) {
      setSantriList((prev) => prev.filter((s) => s.id !== santri.id));
      showToast(`Data ${santri.nama} dihapus.`);
      return;
    }
    await deleteSantriRecord(santri.id);
    showToast(`Data ${santri.nama} dihapus.`);
  };

  const handleAddCatatan = async (input: {
    santriId: string;
    santriNama: string;
    kamarId: string;
    kamarNama: string;
    jenis: JenisCatatan;
    judul: string;
    deskripsi: string;
    poin: number;
    tanggal: string;
  }) => {
    if (isDemoMode) {
      const newCat: Catatan = {
        id: slugifyId('catatan', input.judul),
        ...input,
        dicatatOlehNama: pengurusNama,
        dicatatOlehUid: 'demo-uid',
      };
      setCatatanList((prev) => [newCat, ...prev]);
      if (input.santriId && input.poin > 0) {
        setSantriList((prev) =>
          prev.map((s) => {
            if (s.id !== input.santriId) return s;
            return {
              ...s,
              poinPositif: input.jenis === 'positif' ? s.poinPositif + input.poin : s.poinPositif,
              poinPelanggaran:
                input.jenis === 'pelanggaran' ? s.poinPelanggaran + input.poin : s.poinPelanggaran,
            };
          }),
        );
      }
      showToast('Catatan tersimpan.');
      return;
    }

    await addCatatanRecord({ ...input, dicatatOlehNama: pengurusNama });
    showToast(
      isOnline
        ? 'Catatan tersimpan & tersinkron.'
        : 'Catatan disimpan di HP & akan sinkron otomatis.',
    );
  };

  const handleUpdateCatatan = async (input: {
    oldCatatan: Catatan;
    jenis: JenisCatatan;
    judul: string;
    deskripsi: string;
    poin: number;
    tanggal: string;
  }) => {
    const cleanPoin =
      input.jenis === 'kesehatan' || input.jenis === 'kamar'
        ? 0
        : Math.max(0, Math.min(100, Math.round(input.poin)));
    const targetSantri = santriList.find((s) => s.id === input.oldCatatan.santriId);

    if (isDemoMode) {
      setCatatanList((prev) =>
        prev.map((c) =>
          c.id === input.oldCatatan.id
            ? {
                ...c,
                jenis: input.jenis,
                judul: input.judul,
                deskripsi: input.deskripsi,
                poin: cleanPoin,
                tanggal: input.tanggal,
              }
            : c,
        ),
      );
      if (targetSantri) {
        const { deltaPositif, deltaPelanggaran } = computeSantriPointDeltasForCatatanEdit(
          input.oldCatatan,
          { jenis: input.jenis, poin: cleanPoin },
        );
        if (deltaPositif !== 0 || deltaPelanggaran !== 0) {
          setSantriList((prev) =>
            prev.map((s) =>
              s.id === targetSantri.id
                ? applyPointDelta(s, deltaPositif, deltaPelanggaran)
                : s,
            ),
          );
        }
      }
      showToast('Catatan berhasil diperbarui.');
      return;
    }

    await updateCatatanRecord({
      oldCatatan: input.oldCatatan,
      santri: targetSantri,
      jenis: input.jenis,
      judul: input.judul,
      deskripsi: input.deskripsi,
      poin: cleanPoin,
      tanggal: input.tanggal,
    });
    showToast('Catatan berhasil diperbarui.');
  };

  const handleDeleteCatatan = async (catatan: Catatan) => {
    const targetSantri = santriList.find((s) => s.id === catatan.santriId);
    if (isDemoMode) {
      setCatatanList((prev) => prev.filter((c) => c.id !== catatan.id));
      if (targetSantri) {
        const { deltaPositif, deltaPelanggaran } = computeSantriPointDeltasForCatatanDelete(catatan);
        if (deltaPositif !== 0 || deltaPelanggaran !== 0) {
          setSantriList((prev) =>
            prev.map((s) =>
              s.id === targetSantri.id
                ? applyPointDelta(s, deltaPositif, deltaPelanggaran)
                : s,
            ),
          );
        }
      }
      showToast('Catatan dihapus.');
      return;
    }

    await deleteCatatanRecord(catatan, targetSantri);
    showToast('Catatan dihapus.');
  };

  const handleAddPerizinan = async (input: {
    santriId: string;
    santriNama: string;
    kamarId: string;
    kamarNama: string;
    keperluan: string;
    penjemput: string;
    waktuKeluar: string;
    estimasiKembali: string;
  }) => {
    if (isDemoMode) {
      const newIzin: Perizinan = {
        id: slugifyId('izin', input.santriNama),
        ...input,
        waktuKembali: '',
        status: 'keluar',
        dicatatOlehNama: pengurusNama,
        dicatatOlehUid: 'demo-uid',
        dikembalikanOlehNama: '',
      };
      setPerizinanList((prev) => [newIzin, ...prev]);
      setSantriList((prev) =>
        prev.map((s) => (s.id === input.santriId ? { ...s, status: 'pulang' } : s)),
      );
      showToast(`Izin keluar ${input.santriNama} dicatat.`);
      return;
    }

    await addPerizinanRecord({ ...input, dicatatOlehNama: pengurusNama });
    showToast(`Izin keluar ${input.santriNama} dicatat.`);
  };

  const handleMarkKembali = async (izin: Perizinan, waktuKembali: string) => {
    if (isDemoMode) {
      setPerizinanList((prev) =>
        prev.map((p) =>
          p.id === izin.id
            ? {
                ...p,
                status: 'kembali',
                waktuKembali,
                dikembalikanOlehNama: pengurusNama,
              }
            : p,
        ),
      );
      setSantriList((prev) =>
        prev.map((s) => (s.id === izin.santriId ? { ...s, status: 'aktif' } : s)),
      );
      showToast(`${izin.santriNama} ditandai sudah kembali.`);
      return;
    }

    await markPerizinanKembali({
      izinId: izin.id,
      santriId: izin.santriId,
      waktuKembali,
      dikembalikanOlehNama: pengurusNama,
    });
    showToast(`${izin.santriNama} ditandai sudah kembali.`);
  };

  const handleUpdatePerizinan = async (input: {
    izin: Perizinan;
    keperluan: string;
    penjemput: string;
    waktuKeluar: string;
    estimasiKembali: string;
    status: Perizinan['status'];
    waktuKembali: string;
  }) => {
    const dikembalikanNama =
      input.status === 'kembali'
        ? input.izin.dikembalikanOlehNama || pengurusNama
        : '';

    if (isDemoMode) {
      setPerizinanList((prev) =>
        prev.map((p) =>
          p.id === input.izin.id
            ? {
                ...p,
                keperluan: input.keperluan,
                penjemput: input.penjemput,
                waktuKeluar: input.waktuKeluar,
                estimasiKembali: input.estimasiKembali,
                status: input.status,
                waktuKembali: input.status === 'kembali' ? input.waktuKembali : '',
                dikembalikanOlehNama: dikembalikanNama,
              }
            : p,
        ),
      );
      setSantriList((prev) =>
        prev.map((s) =>
          s.id === input.izin.santriId
            ? { ...s, status: input.status === 'kembali' ? 'aktif' : 'pulang' }
            : s,
        ),
      );
      showToast(`Izin ${input.izin.santriNama} diperbarui.`);
      return;
    }

    await updatePerizinanRecord({
      izinId: input.izin.id,
      santriId: input.izin.santriId,
      keperluan: input.keperluan,
      penjemput: input.penjemput,
      waktuKeluar: input.waktuKeluar,
      estimasiKembali: input.estimasiKembali,
      status: input.status,
      waktuKembali: input.waktuKembali,
      dikembalikanOlehNama: dikembalikanNama,
    });
    showToast(`Izin ${input.izin.santriNama} diperbarui.`);
  };

  const handleDeletePerizinan = async (izin: Perizinan) => {
    const targetSantri = santriList.find((s) => s.id === izin.santriId);
    if (isDemoMode) {
      setPerizinanList((prev) => prev.filter((p) => p.id !== izin.id));
      if (targetSantri && izin.status !== 'kembali' && targetSantri.status === 'pulang') {
        setSantriList((prev) =>
          prev.map((s) => (s.id === targetSantri.id ? { ...s, status: 'aktif' } : s)),
        );
      }
      showToast('Data perizinan dihapus.');
      return;
    }

    await deletePerizinanRecord(izin, targetSantri);
    showToast('Data perizinan dihapus.');
  };

  const handleSaveTampilan = async (
    next: Omit<PondokTampilan, 'id' | 'updatedBy' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (isDemoMode) {
      setTampilan((prev) => ({
        ...prev,
        ...next,
        updatedBy: 'demo-uid',
      }));
      showToast('Logo dan tema pondok diperbarui.');
      return;
    }
    await savePondokTampilan(next, Boolean(tampilan.updatedBy));
    showToast('Logo dan tema pondok tersimpan.');
  };

  const handleSaveKamar = async (input: {
    nama: string;
    asrama: string;
    kapasitas: number;
    waliKamarNama: string;
  }) => {
    if (isDemoMode) {
      const newKamar: Kamar = {
        id: slugifyId('kamar', input.nama),
        ...input,
        aktif: true,
      };
      setKamarList((prev) => [...prev, newKamar]);
      return;
    }
    await saveKamar(input);
  };

  const handleSavePengurus = async (input: {
    email: string;
    nama: string;
    peran: 'admin' | 'pengurus';
    kamarIds: string[];
    aktif: boolean;
    isExisting: boolean;
  }) => {
    if (isDemoMode) {
      const id = emailToDocId(input.email);
      setPengurusList((prev) => {
        const next: PengurusAkses = {
          id,
          email: input.email,
          nama: input.nama,
          peran: input.peran,
          kamarIds: input.kamarIds,
          aktif: input.aktif,
          updatedBy: 'demo-uid',
        };
        return prev.some((p) => p.id === id)
          ? prev.map((p) => (p.id === id ? next : p))
          : [...prev, next];
      });
      return;
    }
    await savePengurusAkses(input);
  };

  const handleDeletePengurus = async (docId: string) => {
    if (isDemoMode) {
      setPengurusList((prev) => prev.filter((p) => p.id !== docId));
      return;
    }
    await deletePengurusAkses(docId);
  };

  const handleSeedContoh = async () => {
    if (isDemoMode) return;
    await seedPondokContoh(pengurusNama);
    showToast('Data contoh pondok berhasil ditambahkan.');
  };

  // Gate 1: Auth readiness
  if (!authReady && !isDemoMode) {
    return (
      <div className={`min-h-screen ${temaInfo.canvasClass} flex items-center justify-center p-6`}>
        <div className="text-center space-y-2">
          <div className={`w-10 h-10 rounded-xl ${accent.logoBg} mx-auto animate-pulse`} />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Memuat sesi pengurus...
          </p>
        </div>
      </div>
    );
  }

  // Gate 2: Not signed in (unless demo mode)
  if (!isDemoMode && !user) {
    return (
      <LoginScreen
        tampilan={tampilan}
        onGoogleLogin={() => void handleGoogleLogin()}
        onStartDemo={() => setIsDemoMode(true)}
        loading={loginLoading}
        errorMsg={loginError}
      />
    );
  }

  // Gate 3: Signed in via Google -> Check verification & pengurus allowlist
  if (!isDemoMode && user) {
    if (!user.emailVerified) {
      return (
        <AccessDeniedScreen
          tampilan={tampilan}
          email={user.email || '-'}
          reason="unverified"
          onLogout={() => void handleLogout()}
        />
      );
    }
    if (aksesLoading || !aksesChecked) {
      return (
        <div className={`min-h-screen ${temaInfo.canvasClass} flex items-center justify-center p-6`}>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Memeriksa izin akses pengurus...
          </p>
        </div>
      );
    }
    if (!isBootstrapAdmin && !myAkses) {
      return (
        <AccessDeniedScreen
          tampilan={tampilan}
          email={user.email || '-'}
          reason="not_registered"
          onLogout={() => void handleLogout()}
        />
      );
    }
    if (!isBootstrapAdmin && myAkses && !myAkses.aktif) {
      return (
        <AccessDeniedScreen
          tampilan={tampilan}
          email={user.email || '-'}
          reason="inactive"
          onLogout={() => void handleLogout()}
        />
      );
    }
  }

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'patroli', label: 'Patroli', icon: ClipboardCheck },
    { id: 'santri', label: 'Santri', icon: Users },
    { id: 'catatan', label: 'Catatan', icon: ClipboardList },
    { id: 'rekap', label: 'Rekap', icon: BarChart3 },
  ];

  const syncStatusBadge = !isOnline ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
      <CloudOff className="w-3.5 h-3.5" />
      Offline (Simpan Lokal)
    </span>
  ) : pendingSync ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
      Menyinkronkan...
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
      <Wifi className="w-3.5 h-3.5" />
      Tersinkron
    </span>
  );

  return (
    <div className={`relative min-h-screen ${temaInfo.canvasClass} flex flex-col lg:flex-row transition-colors`}>
      <SantriBackground tema={tampilan.temaLatar} />

      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 relative z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-r border-slate-200 dark:border-slate-800 p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <PondokLogo
              logoDataUrl={tampilan.logoDataUrl}
              ikonPreset={tampilan.ikonPreset}
              warnaAksen={tampilan.warnaAksen}
              namaPondok={tampilan.namaPondok}
              sizeClass="w-10 h-10 rounded-xl"
            />
            <div className="min-w-0">
              <span className="block text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {tampilan.namaPondok}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                {isAdmin ? 'Admin / Pengasuh' : 'Pengurus Kamar'}
              </span>
            </div>
          </div>

          <nav aria-label="Menu utama pengurus" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                    active
                      ? accent.activeNav
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="px-1">{syncStatusBadge}</div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{pengurusNama}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {isDemoMode ? 'Mode Simulasi Lokal' : user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {isDemoMode ? 'Keluar Simulasi' : 'Keluar Akun'}
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header (56px) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <PondokLogo
            logoDataUrl={tampilan.logoDataUrl}
            ikonPreset={tampilan.ikonPreset}
            warnaAksen={tampilan.warnaAksen}
            namaPondok={tampilan.namaPondok}
            sizeClass="w-8 h-8 rounded-lg"
          />
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
            {tampilan.namaPondok}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {syncStatusBadge}
          <button
            type="button"
            onClick={() => void handleLogout()}
            aria-label={isDemoMode ? 'Keluar Simulasi' : 'Keluar Akun'}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 min-w-0 px-4 pt-4 pb-24 sm:px-6 lg:p-8 max-w-7xl mx-auto w-full space-y-4">
        {isDemoMode && (
          <div className="rounded-2xl bg-amber-50/95 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-100">
              <strong>Mode Simulasi Lapangan:</strong> Data contoh berjalan lokal agar alur kerja mudah dicoba sebelum masuk dengan akun Google pondok.
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="text-xs font-bold text-amber-950 dark:text-amber-200 underline self-start sm:self-auto whitespace-nowrap"
            >
              Masuk dengan Google
            </button>
          </div>
        )}

        {!isOnline && (
          <div className="rounded-2xl bg-amber-50/95 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-100 flex items-center gap-2">
            <CloudOff className="w-4 h-4 shrink-0" />
            <span>
              Koneksi internet terputus. Pencatatan tetap berjalan dan tersimpan aman di HP untuk disinkronkan otomatis nanti.
            </span>
          </div>
        )}

        <div className="lg:hidden flex justify-end">
          <PWAInstallButton />
        </div>

        {activeTab === 'patroli' && (
          <PatroliView
            kamarList={kamarList}
            selectedKamarId={selectedKamarId}
            onSelectKamar={setSelectedKamarId}
            santriList={santriList}
            kehadiranList={kehadiranList}
            catatanList={catatanList}
            perizinanList={perizinanList}
            pengurusNama={pengurusNama}
            warnaAksen={tampilan.warnaAksen}
            onSaveKehadiran={handleSaveKehadiran}
            onOpenSantriSheet={setSheetSantri}
            onOpenCatatanTab={() => setActiveTab('catatan')}
          />
        )}

        {activeTab === 'santri' && (
          <SantriView
            kamarList={kamarList}
            santriList={santriList}
            selectedKamarId={selectedKamarId}
            warnaAksen={tampilan.warnaAksen}
            onSelectKamar={setSelectedKamarId}
            onOpenSantriSheet={setSheetSantri}
            onCreateSantri={handleCreateSantri}
          />
        )}

        {activeTab === 'catatan' && (
          <CatatanView
            kamarList={kamarList}
            santriList={santriList}
            catatanList={catatanList}
            perizinanList={perizinanList}
            warnaAksen={tampilan.warnaAksen}
            onAddPerizinan={handleAddPerizinan}
            onMarkKembali={handleMarkKembali}
            onUpdatePerizinan={handleUpdatePerizinan}
            onDeletePerizinan={handleDeletePerizinan}
            onAddCatatan={handleAddCatatan}
            onUpdateCatatan={handleUpdateCatatan}
            onDeleteCatatan={handleDeleteCatatan}
          />
        )}

        {activeTab === 'rekap' && (
          <RekapView
            isAdmin={isAdmin}
            isDemoMode={isDemoMode}
            tampilan={tampilan}
            kamarList={kamarList}
            santriList={santriList}
            kehadiranList={kehadiranList}
            catatanList={catatanList}
            perizinanList={perizinanList}
            pengurusList={pengurusList}
            onSaveTampilan={handleSaveTampilan}
            onSaveKamar={handleSaveKamar}
            onSavePengurus={handleSavePengurus}
            onDeletePengurus={handleDeletePengurus}
            onSeedContoh={handleSeedContoh}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px) — Ergonomic Thumb Reach */}
      <nav
        aria-label="Navigasi bawah pengurus"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 h-16 pb-safe"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                active
                  ? accent.navText
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Santri Bottom Sheet */}
      {sheetSantri && (
        <SantriActionSheet
          santri={sheetSantri}
          kamarList={kamarList}
          isAdmin={isAdmin}
          warnaAksen={tampilan.warnaAksen}
          onClose={() => setSheetSantri(null)}
          onAddCatatan={handleAddCatatan}
          onAddPerizinan={handleAddPerizinan}
          onUpdateSantri={handleUpdateSantri}
          onDeleteSantri={handleDeleteSantri}
        />
      )}

      {/* Non-blocking Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-auto lg:top-5 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl bg-slate-900 dark:bg-slate-800 border border-slate-700 text-white px-4 py-3 text-xs sm:text-sm font-medium shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
