-- CreateTable
CREATE TABLE "pengaturan_pembayaran" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "judul_laman" TEXT NOT NULL,
    "subjudul_laman" TEXT NOT NULL,
    "instruksi_pembayaran" TEXT NOT NULL,
    "catatan_tambahan" TEXT,
    "kontak_konfirmasi" TEXT NOT NULL,
    "alamat_pembayaran_tunai" TEXT NOT NULL,
    "jam_layanan_pembayaran" TEXT NOT NULL,
    "rekening_json" JSONB NOT NULL,
    "qris_image_path" TEXT,
    "updated_by_id" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pengaturan_pembayaran_pkey" PRIMARY KEY ("id")
);
