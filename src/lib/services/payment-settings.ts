import { z } from "zod";
import { prisma } from "../db";
import { recordAuditLog } from "../audit";

export interface RekeningTujuan {
  id: string;
  bank: string;
  nomorRekening: string;
  atasNama: string;
  cabang?: string;
  aktif: boolean;
}

export interface PaymentSettingsDTO {
  id: string;
  judulLaman: string;
  subjudulLaman: string;
  instruksiPembayaran: string;
  catatanTambahan: string | null;
  kontakKonfirmasi: string;
  alamatPembayaranTunai: string;
  jamLayananPembayaran: string;
  rekening: RekeningTujuan[];
  qrisImagePath: string | null;
  updatedAt: string;
}

export const DEFAULT_PAYMENT_SETTINGS: Omit<PaymentSettingsDTO, "id" | "updatedAt"> = {
  judulLaman: "Checkout & Alamat Pembayaran Resmi",
  subjudulLaman:
    "Selesaikan DP 30% untuk mengunci jadwal unit dan lunasi sisa tagihan sebelum serah terima kendaraan.",
  instruksiPembayaran:
    "1. Transfer sesuai nominal DP 30% atau pelunasan ke salah satu rekening resmi CV. Suka Jalan Indonesia di bawah ini.\n2. Simpan struk / tangkapan layar bukti transfer.\n3. Unggah bukti transfer pada formulir di samping agar diverifikasi manual oleh Admin.\n4. Untuk pelunasan tunai atau penyerahan deposit di lokasi, kunjungi alamat kasir/pool resmi di bawah ini.",
  catatanTambahan:
    "Pembayaran DP 30% wajib melalui transfer bank. Kwitansi resmi otomatis diterbitkan setelah Admin menandai pembayaran Valid.",
  kontakKonfirmasi: "+62 812-5550-0001 (WhatsApp Admin Suka Jalan)",
  alamatPembayaranTunai:
    "Kantor & Pool Pusat CV. Suka Jalan Indonesia, Jl. Pahlawan No. 18, Samarinda Ulu, Kalimantan Timur 75123 (Cabang: Balikpapan & Bontang)",
  jamLayananPembayaran: "Setiap Hari, 07.00 – 22.00 WITA",
  rekening: [
    {
      id: "rek-bca",
      bank: "Bank BCA",
      nomorRekening: "8270-5519-001",
      atasNama: "CV. Suka Jalan Indonesia",
      cabang: "KCU Samarinda",
      aktif: true,
    },
    {
      id: "rek-mandiri",
      bank: "Bank Mandiri",
      nomorRekening: "148-00-2026055-1",
      atasNama: "CV. Suka Jalan Indonesia",
      cabang: "KC Samarinda Sudirman",
      aktif: true,
    },
    {
      id: "rek-bri",
      bank: "Bank BRI",
      nomorRekening: "0082-01-002655-30-4",
      atasNama: "CV. Suka Jalan Indonesia",
      cabang: "KC Samarinda",
      aktif: true,
    },
  ],
  qrisImagePath: null,
};

export const rekeningItemSchema = z.object({
  id: z.string().min(1),
  bank: z.string().trim().min(2, "Nama bank / e-wallet wajib diisi."),
  nomorRekening: z.string().trim().min(4, "Nomor rekening / alamat bayar wajib diisi."),
  atasNama: z.string().trim().min(2, "Nama pemilik rekening wajib diisi."),
  cabang: z.string().trim().optional().default(""),
  aktif: z.boolean().default(true),
});

export const updatePaymentSettingsSchema = z.object({
  judulLaman: z.string().trim().min(3, "Judul laman pembayaran wajib diisi."),
  subjudulLaman: z.string().trim().min(5, "Subjudul laman pembayaran wajib diisi."),
  instruksiPembayaran: z
    .string()
    .trim()
    .min(10, "Instruksi pembayaran minimal 10 karakter."),
  catatanTambahan: z.string().trim().max(1000).nullable().optional(),
  kontakKonfirmasi: z.string().trim().min(5, "Kontak konfirmasi wajib diisi."),
  alamatPembayaranTunai: z
    .string()
    .trim()
    .min(10, "Alamat pembayaran kantor/pool wajib diisi."),
  jamLayananPembayaran: z.string().trim().min(3, "Jam layanan pembayaran wajib diisi."),
  rekening: z
    .array(rekeningItemSchema)
    .min(1, "Minimal harus tersedia 1 rekening / alamat pembayaran."),
});

function toDTO(row: {
  id: string;
  judulLaman: string;
  subjudulLaman: string;
  instruksiPembayaran: string;
  catatanTambahan: string | null;
  kontakKonfirmasi: string;
  alamatPembayaranTunai: string;
  jamLayananPembayaran: string;
  rekeningJson: unknown;
  qrisImagePath: string | null;
  updatedAt: Date;
}): PaymentSettingsDTO {
  const rekening = Array.isArray(row.rekeningJson)
    ? (row.rekeningJson as RekeningTujuan[])
    : DEFAULT_PAYMENT_SETTINGS.rekening;

  return {
    id: row.id,
    judulLaman: row.judulLaman,
    subjudulLaman: row.subjudulLaman,
    instruksiPembayaran: row.instruksiPembayaran,
    catatanTambahan: row.catatanTambahan,
    kontakKonfirmasi: row.kontakKonfirmasi,
    alamatPembayaranTunai: row.alamatPembayaranTunai,
    jamLayananPembayaran: row.jamLayananPembayaran,
    rekening,
    qrisImagePath: row.qrisImagePath,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getPaymentSettings(): Promise<PaymentSettingsDTO> {
  const existing = await prisma.pengaturanPembayaran.findUnique({
    where: { id: "default" },
  });

  if (existing) {
    return toDTO(existing);
  }

  const created = await prisma.pengaturanPembayaran.create({
    data: {
      id: "default",
      judulLaman: DEFAULT_PAYMENT_SETTINGS.judulLaman,
      subjudulLaman: DEFAULT_PAYMENT_SETTINGS.subjudulLaman,
      instruksiPembayaran: DEFAULT_PAYMENT_SETTINGS.instruksiPembayaran,
      catatanTambahan: DEFAULT_PAYMENT_SETTINGS.catatanTambahan,
      kontakKonfirmasi: DEFAULT_PAYMENT_SETTINGS.kontakKonfirmasi,
      alamatPembayaranTunai: DEFAULT_PAYMENT_SETTINGS.alamatPembayaranTunai,
      jamLayananPembayaran: DEFAULT_PAYMENT_SETTINGS.jamLayananPembayaran,
      rekeningJson: DEFAULT_PAYMENT_SETTINGS.rekening as unknown as object,
      qrisImagePath: null,
    },
  });

  return toDTO(created);
}

export async function updatePaymentSettings(
  adminUserId: string,
  payload: z.infer<typeof updatePaymentSettingsSchema>
): Promise<PaymentSettingsDTO> {
  const data = updatePaymentSettingsSchema.parse(payload);
  // Pastikan record default sudah ada
  await getPaymentSettings();

  const updated = await prisma.pengaturanPembayaran.update({
    where: { id: "default" },
    data: {
      judulLaman: data.judulLaman,
      subjudulLaman: data.subjudulLaman,
      instruksiPembayaran: data.instruksiPembayaran,
      catatanTambahan: data.catatanTambahan || null,
      kontakKonfirmasi: data.kontakKonfirmasi,
      alamatPembayaranTunai: data.alamatPembayaranTunai,
      jamLayananPembayaran: data.jamLayananPembayaran,
      rekeningJson: data.rekening as unknown as object,
      updatedById: adminUserId,
    },
  });

  await recordAuditLog({
    userId: adminUserId,
    entityType: "PengaturanPembayaran",
    entityId: "default",
    action: "UPDATE_PAYMENT_SETTINGS",
    oldStatus: null,
    newStatus: "UPDATED",
    note: `Admin memperbarui kustomisasi laman pembayaran & ${data.rekening.length} rekening tujuan.`,
  });

  return toDTO(updated);
}

export async function updatePaymentQrisImage(
  adminUserId: string,
  qrisImagePath: string | null
): Promise<PaymentSettingsDTO> {
  await getPaymentSettings();
  const updated = await prisma.pengaturanPembayaran.update({
    where: { id: "default" },
    data: {
      qrisImagePath,
      updatedById: adminUserId,
    },
  });

  await recordAuditLog({
    userId: adminUserId,
    entityType: "PengaturanPembayaran",
    entityId: "default",
    action: qrisImagePath ? "UPLOAD_QRIS_IMAGE" : "REMOVE_QRIS_IMAGE",
    oldStatus: null,
    newStatus: qrisImagePath ? "ACTIVE" : "REMOVED",
    note: qrisImagePath
      ? "Admin mengunggah gambar QRIS baru untuk laman checkout."
      : "Admin menghapus gambar QRIS dari laman checkout.",
  });

  return toDTO(updated);
}
