# Spesifikasi Keamanan Firestore — Amanah Pondok

## 1. Invarian Data & Hak Akses
1. **Gerbang Autentikasi Google**: Tidak ada akses baca/tulis tanpa akun Google terverifikasi (`request.auth != null && request.auth.token.email_verified == true`).
2. **Daftar Putih Pengurus (`pengurus_akses`)**: Pengguna yang login dengan Google tetap ditolak oleh aturan database kecuali email-nya terdaftar dan berstatus `aktif == true` di `pengurus_akses`, atau merupakan Admin bootstrap (`wildan.anshari57@gmail.com`).
3. **Isolasi Kamar Binaan**: Pengurus biasa (`peran == 'pengurus'`) hanya dapat membaca (`get`, `list`) dan mengubah data `kamar`, `santri`, `kehadiran`, `catatan`, dan `perizinan` milik `kamarId` yang tercantum pada `kamarIds` miliknya. Pengurus tidak dapat membaca atau memindahkan santri milik kamar lain.
4. **Isolasi PII Pengurus**: Pengurus biasa hanya boleh membaca dokumen `pengurus_akses` miliknya sendiri (`aksesId == myEmailId()`). Hanya Admin (`peran == 'admin'`) yang boleh melihat daftar seluruh pengurus atau mengubah peran/kamar binaan.
5. **Integritas Identitas & Waktu**: `dicatatOlehUid` harus sama dengan `request.auth.uid`, serta `createdAt`/`updatedAt` wajib menggunakan waktu server (`request.time`).
6. **Penguncian Status Akhir**: Dokumen `perizinan` yang sudah berstatus `'kembali'` tidak dapat diubah lagi oleh pengurus biasa (hanya Admin yang dapat mengoreksi jika diperlukan).

## 2. "Dirty Dozen" Payloads (Skenario Pengujian Penolakan `PERMISSION_DENIED`)
1. **Pengguna Non-Terverifikasi**: Menulis ke `catatan` dengan `email_verified: false` (sekalipun email cocok dengan admin).
2. **Akun Google Asing (Bukan Pengurus)**: Membaca daftar `santri` atau `kamar` menggunakan akun Gmail pribadi yang tidak ada di `pengurus_akses`.
3. **Pengurus Non-Aktif**: Pengurus yang dicabut aksesnya (`aktif: false`) mencoba mencatat `kehadiran`.
4. **Eskalasi Hak Akses Sendiri**: Pengurus biasa mencoba membuat/mengubah dokumen `pengurus_akses` miliknya agar `peran: 'admin'` atau menambah `kamarIds`.
5. **Lintas Kamar (Read)**: Pengurus Kamar A mencoba membaca atau `list` `santri` dari Kamar B.
6. **Lintas Kamar (Write)**: Pengurus Kamar A mencoba membuat `catatan` pelanggaran untuk santri di Kamar B.
7. **Pencurian Santri**: Pengurus Kamar A mencoba `update` dokumen `santri` untuk memindahkan `kamarId` ke Kamar B.
8. **Shadow Field Injection**: Mengirim `isAdmin: true` atau `ghostField: "hack"` saat membuat `catatan`.
9. **Identity Spoofing**: Mengirim `dicatatOlehUid` milik pengurus lain saat membuat `catatan` atau `perizinan`.
10. **ID Poisoning**: Mengirim `santriId` berisi karakter ilegal (`../admin` atau string > 128 karakter).
11. **Bypass Status Terminal**: Pengurus biasa mencoba mengubah `perizinan` yang sudah berstatus `'kembali'` kembali menjadi `'keluar'`.
12. **Timestamp Manipulation**: Mengirim `createdAt` atau `updatedAt` buatan klien yang tidak sama dengan `request.time`.
