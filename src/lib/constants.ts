export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_SIGNATURE_BYTES = 1 * 1024 * 1024; // 1 MB
export const MIN_RENTAL_HOURS = 24;
export const DP_PERCENTAGE = 0.3;
export const DEFAULT_DEPOSIT_AMOUNT = Number(
  process.env.DEFAULT_DEPOSIT_AMOUNT ?? "2500000"
);

export const CHECKLIST_BAGIAN_KENDARAAN = [
  { key: "bodi_depan", label: "Bodi Depan & Bumper" },
  { key: "bodi_belakang", label: "Bodi Belakang & Bagasi" },
  { key: "bodi_kiri", label: "Bodi Samping Kiri" },
  { key: "bodi_kanan", label: "Bodi Samping Kanan" },
  { key: "kaca_spion", label: "Kaca & Spion" },
  { key: "lampu", label: "Lampu Depan, Rem & Sein" },
  { key: "roda_ban", label: "Roda, Velg & Ban" },
  { key: "interior", label: "Interior, AC & Audio" },
] as const;

export const DAFTAR_PERLENGKAPAN = [
  { key: "stnk", label: "STNK Asli / Fotokopi Sah" },
  { key: "kunci_utama", label: "Kunci Utama & Remote" },
  { key: "ban_serep", label: "Ban Serep" },
  { key: "dongkrak", label: "Dongkrak & Kunci Roda" },
  { key: "segitiga_pengaman", label: "Segitiga Pengaman" },
  { key: "kotak_p3k", label: "Kotak P3K" },
  { key: "apar", label: "APAR Mini" },
  { key: "karpet_bersih", label: "Karpet & Kebersihan Kabin" },
] as const;

export const LEVEL_BBM_OPTIONS = [
  "Penuh (4/4)",
  "Tiga Perempat (3/4)",
  "Setengah (2/4)",
  "Seperempat (1/4)",
  "Hampir Habis (<1/4)",
] as const;

export const MIN_HANDOVER_PHOTOS = 4;

export const STATUS_VERIFIKASI_LABEL: Record<string, string> = {
  MENUNGGU: "Menunggu Verifikasi",
  PERLU_PERBAIKAN: "Perlu Perbaikan",
  DISETUJUI: "Disetujui",
  DITOLAK: "Ditolak",
};

export const STATUS_DOKUMEN_LABEL: Record<string, string> = {
  MENUNGGU: "Menunggu",
  TERVERIFIKASI: "Terverifikasi",
  PERLU_PERBAIKAN: "Perlu Perbaikan",
  DITOLAK: "Ditolak",
};

export const STATUS_KENDARAAN_LABEL: Record<string, string> = {
  TERSEDIA: "Tersedia",
  DIPESAN: "Dipesan",
  DISEWA: "Disewa",
  PERAWATAN: "Perawatan",
};

export const STATUS_BOOKING_LABEL: Record<string, string> = {
  DIAJUKAN: "Diajukan",
  MENUNGGU_DP: "Menunggu DP 30%",
  DIKONFIRMASI: "Dikonfirmasi",
  DIBATALKAN: "Dibatalkan",
  SELESAI: "Selesai",
};

export const STATUS_RENTAL_LABEL: Record<string, string> = {
  MENUNGGU_SERAH_TERIMA: "Menunggu Serah Terima",
  AKTIF: "Sedang Disewa (Aktif)",
  MENUNGGU_PEMERIKSAAN_KEMBALI: "Menunggu Pemeriksaan Kembali",
  DITUTUP: "Selesai (Ditutup)",
};

export const STATUS_PEMBAYARAN_LABEL: Record<string, string> = {
  MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
  VALID: "Valid",
  DITOLAK: "Tidak Valid / Ditolak",
};

export const STATUS_DEPOSIT_LABEL: Record<string, string> = {
  BELUM_BAYAR: "Belum Dibayar",
  DITERIMA: "Diterima",
  DIKEMBALIKAN: "Dikembalikan",
  DIPOTONG: "Dipotong Kerusakan/Denda",
};

export const JENIS_PEMBAYARAN_LABEL: Record<string, string> = {
  DP: "Uang Muka (DP 30%)",
  PELUNASAN: "Pelunasan Rental",
  DEPOSIT: "Deposit Jaminan",
  DENDA_KERUSAKAN: "Denda / Biaya Kerusakan",
};

export const JENIS_DOKUMEN_LABEL: Record<string, string> = {
  KTP: "KTP",
  SIM: "SIM A",
  KK: "Kartu Keluarga (KK)",
  NPWP: "NPWP",
  KARTU_PEGAWAI: "Kartu Pegawai / ID Kerja",
  TIKET_PESAWAT: "Tiket Pesawat / Hotel",
  LAINNYA: "Dokumen Pendukung Lainnya",
};
