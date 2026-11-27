# Izin Keluar Area Toko MOI

Aplikasi pencatatan izin keluar karyawan dengan tema Lavender, Google Spreadsheet sebagai database, dan notifikasi grup WhatsApp melalui Fonnte.

## Arsitektur

- Frontend + API: Next.js di Vercel.
- Database: Google Spreadsheet melalui Google Apps Script Web App.
- WhatsApp: Fonnte API. Token hanya disimpan di environment server Vercel.
- PWA: manifest tersedia untuk instalasi ke homescreen.

## A. Buat Google Spreadsheet dan Apps Script

1. Buat Google Spreadsheet baru, misalnya `Database Izin Keluar Toko MOI`.
2. Buka **Extensions > Apps Script**.
3. Hapus kode awal, lalu salin seluruh isi `google-apps-script/Code.gs`.
4. Ganti `SECRET_KEY` dengan secret acak panjang, misalnya string acak 32+ karakter. Jangan gunakan contoh ini untuk produksi.
5. Klik **Save**.
6. Pilih **Deploy > New deployment**.
7. Klik ikon roda gigi, pilih **Web app**.
8. Execute as: **Me**.
9. Who has access: **Anyone** (endpoint dilindungi secret bersama; jangan bagikan URL/secret).
10. Klik Deploy, izinkan akses yang diminta Google, lalu salin URL Web App yang berakhiran `/exec`.
11. Buka URL `/exec` di browser. Respons `API aktif` berarti deployment berjalan. Tab `Data Izin` dibuat otomatis saat request pertama.

**Penting:** Jika mengubah kode Apps Script setelah deployment, buka **Deploy > Manage deployments > Edit > Version: New version > Deploy** agar versi Web App ikut diperbarui.

## B. Konfigurasi Fonnte untuk grup

1. Daftar/login di https://fonnte.com/ dan buat/aktifkan device.
2. Hubungkan nomor WhatsApp yang akan digunakan dengan scan QR di dashboard Fonnte.
3. Pastikan nomor tersebut sudah menjadi anggota grup WhatsApp perizinan keluar toko.
4. Ambil token API dari dashboard Fonnte.
5. Perbarui daftar grup melalui endpoint `POST https://api.fonnte.com/fetch-group` dengan header `Authorization: TOKEN_ANDA`. Lakukan saat pertama kali atau ketika grup berubah, jangan dipanggil berulang tanpa kebutuhan.
6. Ambil daftar grup melalui `POST https://api.fonnte.com/get-whatsapp-group` dengan header `Authorization: TOKEN_ANDA`.
7. Salin ID grup yang sesuai. Format umumnya seperti `120363xxxxxxxxxx@g.us`.
8. Simpan token dan Group ID di Vercel Environment Variables, bukan di kode frontend.

Dokumentasi:
- https://docs.fonnte.com/
- https://docs.fonnte.com/api-send-message/
- https://docs.fonnte.com/get-whatsapp-group-id/

## C. Deploy ke GitHub dan Vercel

### Upload ke GitHub
1. Ekstrak ZIP ini.
2. Buat repository baru di https://github.com/new.
3. Upload seluruh isi folder project ke repository (pastikan `package.json` berada di root).
4. Jangan upload `.env` atau token API.

### Deploy Vercel
1. Login ke https://vercel.com/.
2. Klik **Add New > Project** lalu import repository GitHub.
3. Framework akan terdeteksi sebagai Next.js.
4. Sebelum deploy, tambahkan Environment Variables berikut:

| Key | Value |
|---|---|
| `GOOGLE_SCRIPT_URL` | URL Apps Script `/exec` |
| `GOOGLE_SCRIPT_SECRET` | Sama persis dengan `SECRET_KEY` di Apps Script |
| `FONNTE_TOKEN` | Token API Fonnte |
| `FONNTE_GROUP_ID` | ID grup WhatsApp |

5. Klik Deploy.
6. Setelah berhasil, buka URL Vercel. Uji dengan membuat satu catatan izin.

Jika environment variable diubah, lakukan redeploy agar konfigurasi baru aktif.

## D. Alur penggunaan

1. Isi nama, waktu, keperluan, dan status.
2. Klik **Kirim Perizinan**.
3. Data disimpan ke tab `Data Izin`.
4. Notifikasi status dikirim ke grup WhatsApp melalui Fonnte.
5. Saat karyawan kembali, klik **Selesaikan** pada riwayat.
6. Spreadsheet diperbarui dan notifikasi selesai dikirim.

## E. Instalasi di Android

1. Buka URL Vercel melalui Chrome Android.
2. Buka menu titik tiga.
3. Pilih **Add to Home screen** atau **Install app** jika tersedia.

## F. Struktur spreadsheet

| Kolom | Isi |
|---|---|
| A | ID unik |
| B | Nama |
| C | Waktu Izin |
| D | Keperluan |
| E | Status |
| F | Waktu Input |
| G | Waktu Selesai |

## G. Catatan operasional dan keamanan

- Jangan pernah menaruh token Fonnte atau secret Apps Script di file frontend, GitHub publik, atau pesan grup.
- Apps Script Web App yang dapat diakses publik tetap dilindungi oleh secret bersama. Jaga secret dan URL deployment.
- API ini cocok untuk penggunaan internal skala kecil/menengah. Apps Script dan kuota gateway memiliki batas penggunaan.
- Pengiriman WhatsApp adalah upaya terpisah setelah data tersimpan. Jika gateway gagal, data tetap ada di spreadsheet dan UI menampilkan pesan kegagalan notifikasi. Kirim ulang secara manual dari dashboard Fonnte bila diperlukan.
- Gateway berbasis perangkat tertaut dapat terputus dan bukan jaminan layanan resmi Meta. Periksa ketentuan WhatsApp dan ketentuan Fonnte.
- Saat pertama kali menguji, gunakan grup uji dan satu data dummy.
