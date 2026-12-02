-- CreateEnum
CREATE TYPE "RoleName" AS ENUM ('PENYEWA', 'ADMIN_OWNER');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('AKTIF', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "StatusVerifikasi" AS ENUM ('MENUNGGU', 'PERLU_PERBAIKAN', 'DISETUJUI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusDokumen" AS ENUM ('MENUNGGU', 'TERVERIFIKASI', 'PERLU_PERBAIKAN', 'DITOLAK');

-- CreateEnum
CREATE TYPE "JenisDokumen" AS ENUM ('KTP', 'SIM', 'KK', 'NPWP', 'KARTU_PEGAWAI', 'TIKET_PESAWAT', 'LAINNYA');

-- CreateEnum
CREATE TYPE "Transmisi" AS ENUM ('MANUAL', 'OTOMATIS');

-- CreateEnum
CREATE TYPE "BahanBakar" AS ENUM ('BENSIN', 'DIESEL', 'HYBRID', 'LISTRIK');

-- CreateEnum
CREATE TYPE "StatusKendaraan" AS ENUM ('TERSEDIA', 'DIPESAN', 'DISEWA', 'PERAWATAN');

-- CreateEnum
CREATE TYPE "StatusBooking" AS ENUM ('DIAJUKAN', 'MENUNGGU_DP', 'DIKONFIRMASI', 'DIBATALKAN', 'SELESAI');

-- CreateEnum
CREATE TYPE "StatusRental" AS ENUM ('MENUNGGU_SERAH_TERIMA', 'AKTIF', 'MENUNGGU_PEMERIKSAAN_KEMBALI', 'DITUTUP');

-- CreateEnum
CREATE TYPE "JenisPembayaran" AS ENUM ('DP', 'PELUNASAN', 'DEPOSIT', 'DENDA_KERUSAKAN');

-- CreateEnum
CREATE TYPE "MetodePembayaran" AS ENUM ('TRANSFER_BANK', 'TUNAI');

-- CreateEnum
CREATE TYPE "StatusPembayaran" AS ENUM ('MENUNGGU_VERIFIKASI', 'VALID', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusDeposit" AS ENUM ('BELUM_BAYAR', 'DITERIMA', 'DIKEMBALIKAN', 'DIPOTONG');

-- CreateEnum
CREATE TYPE "TahapInspeksi" AS ENUM ('AWAL', 'AKHIR');

-- CreateEnum
CREATE TYPE "StatusKondisiItem" AS ENUM ('BAIK', 'CATATAN', 'RUSAK');

-- CreateEnum
CREATE TYPE "JenisFotoInspeksi" AS ENUM ('DEPAN', 'BELAKANG', 'KIRI', 'KANAN', 'INTERIOR', 'ODOMETER', 'BBM', 'KERUSAKAN', 'LAINNYA');

-- CreateEnum
CREATE TYPE "StatusKondisiAkhir" AS ENUM ('SESUAI', 'ADA_KERUSAKAN', 'TERLAMBAT', 'KERUSAKAN_DAN_TERLAMBAT');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "nama_role" "RoleName" NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "hak_akses" JSONB NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "nama_user" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nomor_hp" TEXT NOT NULL,
    "status_user" "UserStatus" NOT NULL DEFAULT 'AKTIF',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kode_customer" TEXT NOT NULL,
    "nama_lengkap" TEXT NOT NULL,
    "nik" TEXT,
    "nomor_sim" TEXT,
    "masa_berlaku_sim" TIMESTAMP(3),
    "nomor_hp" TEXT NOT NULL,
    "alamat" TEXT,
    "status_verifikasi" "StatusVerifikasi" NOT NULL DEFAULT 'MENUNGGU',
    "catatan_verifikasi" TEXT,
    "persetujuan_data_at" TIMESTAMP(3),
    "tanggal_daftar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumen_penyewa" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "jenis_dokumen" "JenisDokumen" NOT NULL,
    "nomor_dokumen" TEXT,
    "file_path" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "status_verifikasi" "StatusDokumen" NOT NULL DEFAULT 'MENUNGGU',
    "catatan_admin" TEXT,
    "tanggal_upload" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dokumen_penyewa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifikasi_penyewa" (
    "id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "verified_by_id" TEXT NOT NULL,
    "tanggal_verifikasi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hasil_verifikasi" "StatusVerifikasi" NOT NULL,
    "catatan_admin" TEXT,

    CONSTRAINT "verifikasi_penyewa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kategori_kendaraan" (
    "id" TEXT NOT NULL,
    "nama_kategori" TEXT NOT NULL,
    "deskripsi" TEXT,
    "default_deposit" INTEGER NOT NULL DEFAULT 2500000,

    CONSTRAINT "kategori_kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kendaraan" (
    "id" TEXT NOT NULL,
    "kategori_id" TEXT NOT NULL,
    "merk" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "nomor_polisi" TEXT NOT NULL,
    "warna" TEXT NOT NULL,
    "jumlah_kursi" INTEGER NOT NULL,
    "transmisi" "Transmisi" NOT NULL,
    "bahan_bakar" "BahanBakar" NOT NULL,
    "harga_harian" INTEGER NOT NULL,
    "nominal_deposit" INTEGER,
    "status_kendaraan" "StatusKendaraan" NOT NULL DEFAULT 'TERSEDIA',
    "foto_utama" TEXT,
    "keterangan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking" (
    "id" TEXT NOT NULL,
    "kode_booking" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "kendaraan_id" TEXT NOT NULL,
    "tanggal_booking" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tanggal_mulai" TIMESTAMP(3) NOT NULL,
    "tanggal_selesai" TIMESTAMP(3) NOT NULL,
    "durasi_hari" INTEGER NOT NULL,
    "total_kesepakatan" INTEGER NOT NULL,
    "nominal_dp_wajib" INTEGER NOT NULL,
    "nominal_deposit_wajib" INTEGER NOT NULL,
    "status_booking" "StatusBooking" NOT NULL DEFAULT 'MENUNGGU_DP',
    "catatan" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rental" (
    "id" TEXT NOT NULL,
    "kode_rental" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "harga_rental" INTEGER NOT NULL,
    "nominal_deposit" INTEGER NOT NULL,
    "status_deposit" "StatusDeposit" NOT NULL DEFAULT 'BELUM_BAYAR',
    "biaya_tambahan" INTEGER NOT NULL DEFAULT 0,
    "total_biaya" INTEGER NOT NULL,
    "status_rental" "StatusRental" NOT NULL DEFAULT 'MENUNGGU_SERAH_TERIMA',
    "tanggal_transaksi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rental_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" TEXT NOT NULL,
    "booking_id" TEXT NOT NULL,
    "rental_id" TEXT,
    "nomor_kwitansi" TEXT,
    "jenis_pembayaran" "JenisPembayaran" NOT NULL,
    "metode_pembayaran" "MetodePembayaran" NOT NULL DEFAULT 'TRANSFER_BANK',
    "jumlah_bayar" INTEGER NOT NULL,
    "bukti_pembayaran_path" TEXT,
    "bukti_mime_type" TEXT,
    "status_pembayaran" "StatusPembayaran" NOT NULL DEFAULT 'MENUNGGU_VERIFIKASI',
    "alasan_penolakan" TEXT,
    "verified_by_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "tanggal_pembayaran" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "keterangan" TEXT,

    CONSTRAINT "pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "serah_terima" (
    "id" TEXT NOT NULL,
    "rental_id" TEXT NOT NULL,
    "nomor_berita_acara" TEXT NOT NULL,
    "petugas_id" TEXT NOT NULL,
    "tanggal_serah" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lokasi_serah" TEXT NOT NULL,
    "odometer_awal" INTEGER NOT NULL,
    "bbm_awal" TEXT NOT NULL,
    "perlengkapan_json" JSONB NOT NULL,
    "catatan_awal" TEXT,
    "persetujuan_penyewa" BOOLEAN NOT NULL DEFAULT false,
    "persetujuan_penyewa_at" TIMESTAMP(3),
    "tanda_tangan_penyewa_path" TEXT,
    "persetujuan_petugas" BOOLEAN NOT NULL DEFAULT false,
    "persetujuan_petugas_at" TIMESTAMP(3),
    "tanda_tangan_petugas_path" TEXT,
    "locked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "serah_terima_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengembalian" (
    "id" TEXT NOT NULL,
    "rental_id" TEXT NOT NULL,
    "petugas_id" TEXT NOT NULL,
    "tanggal_kembali" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "odometer_akhir" INTEGER NOT NULL,
    "bbm_akhir" TEXT NOT NULL,
    "perlengkapan_akhir_json" JSONB NOT NULL,
    "status_kondisi_akhir" "StatusKondisiAkhir" NOT NULL,
    "catatan_kerusakan" TEXT,
    "keterlambatan_jam" INTEGER NOT NULL DEFAULT 0,
    "denda" INTEGER NOT NULL DEFAULT 0,
    "tindak_lanjut" TEXT,
    "persetujuan_penyewa" BOOLEAN NOT NULL DEFAULT false,
    "persetujuan_penyewa_at" TIMESTAMP(3),
    "tanda_tangan_penyewa_path" TEXT,
    "persetujuan_petugas" BOOLEAN NOT NULL DEFAULT false,
    "persetujuan_petugas_at" TIMESTAMP(3),
    "tanda_tangan_petugas_path" TEXT,

    CONSTRAINT "pengembalian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kondisi_kendaraan" (
    "id" TEXT NOT NULL,
    "rental_id" TEXT NOT NULL,
    "tahap" "TahapInspeksi" NOT NULL,
    "bagian_kendaraan" TEXT NOT NULL,
    "kondisi" "StatusKondisiItem" NOT NULL,
    "catatan" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kondisi_kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dokumentasi_kendaraan" (
    "id" TEXT NOT NULL,
    "rental_id" TEXT NOT NULL,
    "tahap" "TahapInspeksi" NOT NULL,
    "jenis_foto" "JenisFotoInspeksi" NOT NULL,
    "file_path" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "uploaded_by_id" TEXT NOT NULL,
    "tanggal_upload" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "keterangan" TEXT,

    CONSTRAINT "dokumentasi_kendaraan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance" (
    "id" TEXT NOT NULL,
    "kendaraan_id" TEXT NOT NULL,
    "tanggal_perawatan" TIMESTAMP(3) NOT NULL,
    "tanggal_selesai" TIMESTAMP(3),
    "jenis_perawatan" TEXT NOT NULL,
    "biaya" INTEGER NOT NULL DEFAULT 0,
    "keterangan" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "old_status" TEXT,
    "new_status" TEXT,
    "note_redacted" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laporan" (
    "id" TEXT NOT NULL,
    "jenis_laporan" TEXT NOT NULL,
    "periode" TEXT NOT NULL,
    "jumlah_transaksi" INTEGER NOT NULL,
    "total_pendapatan" INTEGER NOT NULL,
    "generated_by_id" TEXT NOT NULL,
    "tanggal_pembuatan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "laporan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_nama_role_key" ON "roles"("nama_role");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "customers_user_id_key" ON "customers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "customers_kode_customer_key" ON "customers"("kode_customer");

-- CreateIndex
CREATE INDEX "customers_status_verifikasi_idx" ON "customers"("status_verifikasi");

-- CreateIndex
CREATE INDEX "dokumen_penyewa_customer_id_idx" ON "dokumen_penyewa"("customer_id");

-- CreateIndex
CREATE INDEX "verifikasi_penyewa_customer_id_idx" ON "verifikasi_penyewa"("customer_id");

-- CreateIndex
CREATE INDEX "verifikasi_penyewa_verified_by_id_idx" ON "verifikasi_penyewa"("verified_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_kendaraan_nama_kategori_key" ON "kategori_kendaraan"("nama_kategori");

-- CreateIndex
CREATE UNIQUE INDEX "kendaraan_nomor_polisi_key" ON "kendaraan"("nomor_polisi");

-- CreateIndex
CREATE INDEX "kendaraan_kategori_id_idx" ON "kendaraan"("kategori_id");

-- CreateIndex
CREATE INDEX "kendaraan_status_kendaraan_idx" ON "kendaraan"("status_kendaraan");

-- CreateIndex
CREATE UNIQUE INDEX "booking_kode_booking_key" ON "booking"("kode_booking");

-- CreateIndex
CREATE INDEX "booking_customer_id_idx" ON "booking"("customer_id");

-- CreateIndex
CREATE INDEX "booking_kendaraan_id_tanggal_mulai_tanggal_selesai_idx" ON "booking"("kendaraan_id", "tanggal_mulai", "tanggal_selesai");

-- CreateIndex
CREATE INDEX "booking_status_booking_idx" ON "booking"("status_booking");

-- CreateIndex
CREATE UNIQUE INDEX "rental_kode_rental_key" ON "rental"("kode_rental");

-- CreateIndex
CREATE UNIQUE INDEX "rental_booking_id_key" ON "rental"("booking_id");

-- CreateIndex
CREATE INDEX "rental_status_rental_idx" ON "rental"("status_rental");

-- CreateIndex
CREATE UNIQUE INDEX "pembayaran_nomor_kwitansi_key" ON "pembayaran"("nomor_kwitansi");

-- CreateIndex
CREATE INDEX "pembayaran_booking_id_idx" ON "pembayaran"("booking_id");

-- CreateIndex
CREATE INDEX "pembayaran_rental_id_idx" ON "pembayaran"("rental_id");

-- CreateIndex
CREATE INDEX "pembayaran_status_pembayaran_idx" ON "pembayaran"("status_pembayaran");

-- CreateIndex
CREATE UNIQUE INDEX "serah_terima_rental_id_key" ON "serah_terima"("rental_id");

-- CreateIndex
CREATE UNIQUE INDEX "serah_terima_nomor_berita_acara_key" ON "serah_terima"("nomor_berita_acara");

-- CreateIndex
CREATE UNIQUE INDEX "pengembalian_rental_id_key" ON "pengembalian"("rental_id");

-- CreateIndex
CREATE INDEX "kondisi_kendaraan_rental_id_tahap_idx" ON "kondisi_kendaraan"("rental_id", "tahap");

-- CreateIndex
CREATE INDEX "dokumentasi_kendaraan_rental_id_tahap_idx" ON "dokumentasi_kendaraan"("rental_id", "tahap");

-- CreateIndex
CREATE INDEX "maintenance_kendaraan_id_idx" ON "maintenance"("kendaraan_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumen_penyewa" ADD CONSTRAINT "dokumen_penyewa_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifikasi_penyewa" ADD CONSTRAINT "verifikasi_penyewa_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verifikasi_penyewa" ADD CONSTRAINT "verifikasi_penyewa_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kendaraan" ADD CONSTRAINT "kendaraan_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori_kendaraan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking" ADD CONSTRAINT "booking_kendaraan_id_fkey" FOREIGN KEY ("kendaraan_id") REFERENCES "kendaraan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rental" ADD CONSTRAINT "rental_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rental"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "serah_terima" ADD CONSTRAINT "serah_terima_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rental"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "serah_terima" ADD CONSTRAINT "serah_terima_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengembalian" ADD CONSTRAINT "pengembalian_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rental"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengembalian" ADD CONSTRAINT "pengembalian_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kondisi_kendaraan" ADD CONSTRAINT "kondisi_kendaraan_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rental"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kondisi_kendaraan" ADD CONSTRAINT "kondisi_kendaraan_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumentasi_kendaraan" ADD CONSTRAINT "dokumentasi_kendaraan_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rental"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dokumentasi_kendaraan" ADD CONSTRAINT "dokumentasi_kendaraan_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance" ADD CONSTRAINT "maintenance_kendaraan_id_fkey" FOREIGN KEY ("kendaraan_id") REFERENCES "kendaraan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance" ADD CONSTRAINT "maintenance_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan" ADD CONSTRAINT "laporan_generated_by_id_fkey" FOREIGN KEY ("generated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
