# Panduan Eksekusi UAT (15 Skenario Lengkap) — CV. Suka Jalan Indonesia

Dokumen ini menyinkronkan **Dokumen UAT Capstone Project (Total 15 Skenario)** dengan prototipe aplikasi web Next.js + PostgreSQL, termasuk penambahan skenario ke-15 (**`UAT-VER-03`**) untuk menutup alur revisi dokumen pada Proposal Gambar 2.1 dan `KF-02`.

## 1. Pemisahan Lingkungan UAT (Sesuai Dokumen UAT Bagian A)

Aplikasi memisahkan lingkungan pengembangan dan lingkungan UAT secara penuh:
- **Development:** database `sukajalan_dev`, storage `./storage/private` (`.env`)
- **UAT:** database `sukajalan_uat`, storage `./storage/uat-private` (`.env.uat`)

Menjalankan server pada lingkungan UAT:
```bash
set -a && source .env.uat && set +a
npm run dev
```

## 2. Akun & Data Uji Fiktif (`DU-01` s.d. `DU-12`, Tanpa Data Pribadi Asli)

| Kode | Peran / Data | Kredensial / Nilai Uji |
| :--- | :--- | :--- |
| `DU-04` | Admin/Owner UAT | `admin.uat@sukajalan.test` / `UatAdmin2026!` |
| `DU-01` | Penyewa Uji 1 (Disetujui) | `penyewa1.uat@example.test` / `UatPenyewa2026!` |
| `DU-11` | Penyewa Uji 2 (Uji Akses Tanpa Hak) | `penyewa2.uat@example.test` / `UatPenyewa2026!` |
| `DU-05` | Unit Tersedia | `KT 9001 UAT` — Toyota Avanza G (Rp500.000/hari) |
| `DU-05/08` | Unit DP Only (Uji Blokir `UAT-PAY-03`) | `KT 9002 UAT` — Booking `SJI-UAT-PAY03` (DP valid, belum lunas) |
| `DU-05` | Unit Perawatan | `KT 9003 UAT` — Honda HR-V (Status: Perawatan) |

## 3. Matriks 15 Skenario Beta Testing & Bukti Screenshot

| No | ID Skenario | Modul | Skenario Pengujian | Bukti |
| :-: | :--- | :---: | :--- | :--- |
| 1 | `UAT-VER-01` | 1 | Penyewa mendaftar akun baru (`/register`) dan mengunggah KTP + SIM dummy (`/profil`). | `B-VER-01` |
| 2 | `UAT-VER-02` | 1 | Admin membuka `/admin/verifikasi`, memeriksa dokumen, menetapkan *Disetujui / Perlu Perbaikan / Ditolak* + catatan. | `B-VER-02` |
| 3 | **`UAT-VER-03`** *(Baru — Skenario ke-15)* | 1 | Admin set *Perlu Perbaikan* + catatan; Penyewa membaca catatan di `/profil`, mengunggah ulang dokumen valid (status kembali *Menunggu*), lalu Admin menyetujui (*Disetujui*). | `B-VER-03` |
| 4 | `UAT-VAL-01` | 1 | Validasi form kosong pada `/register` atau `/profil` dan penolakan berkas tidak didukung/rusak/terlalu besar (magic bytes). | `B-VAL-01` |
| 5 | `UAT-ARM-01` | 2 | Penyewa melihat daftar kendaraan & ketersediaan pada `/kendaraan` di desktop & smartphone. | `B-ARM-01` |
| 6 | `UAT-BOOK-01` | 2 | Penyewa mengajukan booking dengan durasi minimal 24 jam pada unit tersedia; kode `SJI-BK-...` terbentuk. | `B-BOOK-01` |
| 7 | `UAT-BOOK-02` | 2 | Sistem menolak durasi < 24 jam dan menolak jadwal bertabrakan dengan booking aktif pada unit yang sama. | `B-BOOK-02` |
| 8 | `UAT-PAY-01` | 3 | Admin memeriksa bukti transfer DP 30% di `/admin/pembayaran` dan menandai **Valid** -> booking dikonfirmasi & rental dibuat. | `B-PAY-01` |
| 9 | `UAT-PAY-02` | 3 | Admin menolak bukti pembayaran tidak sesuai + mengisi alasan penolakan -> status *Ditolak*, booking tidak dianggap lunas. | `B-PAY-02` |
| 10 | `UAT-PAY-03` | 3 | Buka serah terima untuk `SJI-UAT-PAY03` (baru bayar DP, belum lunas) -> sistem memblokir penyelesaian serah terima hingga pelunasan diverifikasi *Valid*. | `B-PAY-03` |
| 11 | `UAT-SER-01` | 4 | Admin mengisi odometer awal, BBM awal, checklist, perlengkapan, foto awal, serta **E-Signature Penyewa & Petugas** -> Berita Acara Digital terbit & terkunci. | `B-SER-01` |
| 12 | `UAT-KEM-01` | 4 | Admin mencatat pengembalian (waktu, odometer akhir, BBM akhir, checklist, foto akhir, **E-Signature**) -> data awal tidak tertimpa dan perbandingan awal-akhir tampil jelas. | `B-KEM-01` |
| 13 | `UAT-STAT-01` | 5 | Admin memeriksa transisi status armada (`TERSEDIA` -> `DIPESAN` -> `DISEWA` -> `TERSEDIA`/`PERAWATAN`) dan mencari histori di `/admin/histori`. | `B-STAT-01` |
| 14 | `UAT-SEC-01` | 5 | Uji akses `/admin/dashboard` tanpa login (redirect `/login`), penyewa mengakses `/admin/*` (403), penyewa mengakses `/api/bookings/[id]` milik penyewa lain (403), dan akses `/api/files/document/[id]` tanpa hak (401/403). | `B-SEC-01` |
| 15 | `UAT-RESP-01` | 5 | Uji tampilan & fungsi inti (beranda, katalog, form, dashboard, e-signature) pada layar desktop dan smartphone tanpa konten/kontrol terpotong. | `B-RESP-01` |
