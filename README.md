# Suka Jalan Rental System — CV. Suka Jalan Indonesia

Sistem Informasi Verifikasi Penyewa, Pemesanan, Pembayaran, dan Serah Terima Digital Rental Kendaraan Lepas Kunci untuk **CV. Suka Jalan Indonesia (Suka Jalan Travel Kaltim)**.

Aplikasi web full-stack berbasis **Next.js (App Router)**, **TypeScript**, **Prisma ORM**, dan **PostgreSQL** yang mendigitalisasi alur operasional rental kendaraan lepas kunci—mulai dari pendaftaran dan verifikasi dokumen penyewa (KYC), pemesanan anti-bentrok jadwal, verifikasi pembayaran (DP, pelunasan, deposit), hingga serah terima & pengembalian kendaraan berbasis checklist, foto inspeksi, dan tanda tangan elektronik (*e-signature*).

---

## Fitur Utama

### Portal Penyewa (`PENYEWA`)
- **Registrasi & Profil Verifikasi (KYC):** Pendaftaran akun, pengisian data diri, dan unggah dokumen identitas/pendukung (KTP, SIM, KK, NPWP, dsb.) dengan validasi ukuran & *magic bytes* file.
- **Alur Revisi Dokumen:** Penyewa dapat melihat catatan perbaikan dari admin dan mengunggah ulang dokumen jika status verifikasi *Perlu Perbaikan*.
- **Katalog Armada & Ketersediaan:** Pencarian dan filter kendaraan berdasarkan kategori, transmisi, bahan bakar, kapasitas, serta status ketersediaan real-time.
- **Booking Lepas Kunci:** Pengajuan pemesanan dengan validasi durasi minimal 24 jam dan pencegahan jadwal bertabrakan (*overlap prevention*) pada unit yang sama.
- **Pembayaran & Unggah Bukti:** Mendukung alur DP, pelunasan, deposit, serta pengaturan metode pembayaran (Transfer Bank / QRIS / Tunai).
- **Detail Rental & Berita Acara Digital:** Melihat status rental, dokumen serah terima, serta perbandingan kondisi awal dan akhir kendaraan.

### Portal Admin / Owner (`ADMIN_OWNER`)
- **Dashboard Operasional:** Ringkasan armada, booking aktif, antrean verifikasi penyewa, dan verifikasi pembayaran.
- **Verifikasi Penyewa:** Meninjau dokumen penyewa secara aman melalui endpoint privat dan menetapkan status (*Disetujui*, *Perlu Perbaikan*, atau *Ditolak*) beserta catatan.
- **Manajemen Armada & Perawatan:** Tambah/ubah data kendaraan, unggah foto unit, kelola kategori, dan catat jadwal/status perawatan (`TERSEDIA`, `DIPESAN`, `DISEWA`, `PERAWATAN`).
- **Verifikasi Pembayaran & Pengaturan QRIS:** Validasi bukti transfer DP/pelunasan/deposit dengan proteksi bisnis (serah terima diblokir sebelum pelunasan dinyatakan *Valid*).
- **Serah Terima Digital (*Handover*):** Pencatatan odometer awal, BBM awal, checklist kondisi & perlengkapan, foto inspeksi multi-sudut, serta **E-Signature Penyewa & Petugas** yang menerbitkan dan mengunci Berita Acara Digital.
- **Pengembalian Digital (*Return*):** Pencatatan kondisi akhir tanpa menimpa data awal, lengkap dengan tampilan perbandingan awal vs akhir, foto, e-signature, perhitungan denda/deposit, dan penutupan rental.
- **Histori, Laporan & Audit Log:** Penelusuran histori penyewaan, rekap laporan transaksi, dan pencatatan *audit trail* aktivitas penting.

### Keamanan & Arsitektur Data
- **RBAC (Role-Based Access Control):** Pemisahan hak akses ketat antara `PENYEWA` dan `ADMIN_OWNER` pada halaman maupun API route.
- **Private File Storage:** Berkas dokumen identitas dan bukti pembayaran disimpan di luar direktori `public/` dan hanya disajikan melalui `/api/files/[category]/[id]` setelah pemeriksaan otorisasi kepemilikan/role.
- **Validasi Input & Security Headers:** Validasi skema menggunakan **Zod**, hashing password dengan **bcryptjs**, serta HTTP security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router, React 19)
- **Bahasa:** TypeScript 5
- **Styling:** Tailwind CSS v4, Lucide Icons, Line Awesome
- **Database & ORM:** PostgreSQL + [Prisma ORM 6](https://www.prisma.io/)
- **Validasi & Auth:** Zod, bcryptjs, HTTP-only session cookie
- **Testing:** Vitest

---

## Struktur Direktori

```text
├── docs/                   # Dokumentasi panduan UAT (15 skenario)
├── prisma/                 # Schema Prisma, migrasi SQL, seed dev & UAT
├── public/                 # Aset statis publik (logo, foto armada)
├── scripts/                # Skrip backup & restore PostgreSQL + private storage
├── src/
│   ├── app/
│   │   ├── (auth)/         # Halaman login & register
│   │   ├── (renter)/       # Halaman katalog, booking, profil, detail rental
│   │   ├── admin/          # Dashboard, verifikasi, armada, pembayaran, serah terima, laporan
│   │   └── api/            # REST API Route Handlers (auth, bookings, payments, files, admin)
│   ├── components/         # Komponen UI (signature pad, handover document, condition comparison)
│   └── lib/
│       ├── services/       # Business logic layer (booking, payment, verification, handover, return, report)
│       └── ...             # Auth, RBAC, audit, file validation, private storage, db client
└── tests/                  # Automated tests (E2E business flow & validation/security)
```

---

## Prasyarat

- **Node.js** v20 atau lebih baru
- **PostgreSQL** v15+ (disarankan v16)
- **npm**

---

## Instalasi & Menjalankan Secara Lokal

1. **Clone repository dan masuk ke folder proyek:**
   ```bash
   git clone https://github.com/Febriprdta/suka-jalan-rental-system.git
   cd suka-jalan-rental-system
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Salin dan konfigurasi environment variables:**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dan `PRIVATE_STORAGE_DIR` pada file `.env`:
   ```env
   APP_ENV="development"
   DATABASE_URL="postgresql://localhost:5432/sukajalan_dev?schema=public"
   PRIVATE_STORAGE_DIR="./storage/private"
   DEFAULT_DEPOSIT_AMOUNT="2500000"
   SESSION_MAX_AGE_HOURS="24"
   ```

4. **Jalankan migrasi database dan seed data awal:**
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. **Jalankan development server:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Akun Demo (Hasil `npm run db:seed`)

| Peran | Email | Password |
| :--- | :--- | :--- |
| **Admin / Owner** | `admin@sukajalan.id` | `AdminSukaJalan2026!` |
| **Penyewa Demo** | `penyewa.demo@example.test` | `PenyewaDemo2026!` |

> Untuk lingkungan **UAT** terpisah beserta 15 skenario pengujian dan akun uji fiktif (`DU-01` s.d. `DU-12`), lihat [docs/UAT_CHECKLIST_15_SCENARIOS.md](./docs/UAT_CHECKLIST_15_SCENARIOS.md).

---

## Daftar Perintah NPM

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js |
| `npm run build` | Build aplikasi untuk produksi |
| `npm run start` | Menjalankan server produksi |
| `npm run lint` | Menjalankan ESLint |
| `npm run typecheck` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm run test` | Menjalankan automated test menggunakan Vitest |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Menjalankan migrasi database (`prisma migrate dev`) |
| `npm run db:seed` | Mengisi data awal development (`prisma/seed.ts`) |
| `npm run db:seed:uat` | Mengisi data uji UAT (`prisma/seed-uat.ts`) |
| `npm run db:backup` | Backup database PostgreSQL dan arsip `PRIVATE_STORAGE_DIR` |
| `npm run db:restore` | Restore database PostgreSQL dan arsip private storage |

---

## Pengujian

Menjalankan test suite (validasi keamanan dan alur bisnis E2E):
```bash
npm run test
```

---

## Lisensi

Proyek Tugas Akhir / Capstone Project — **CV. Suka Jalan Indonesia**.
