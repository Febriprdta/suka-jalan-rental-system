import {
  JenisFotoInspeksi,
  StatusKendaraan,
  StatusKondisiItem,
  StatusRental,
  StatusVerifikasi,
  TahapInspeksi,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { recordAuditLog } from "../audit";
import { generateCode } from "../format";
import { savePrivateFile, savePrivateSignature } from "../file-storage";
import { HttpError } from "../rbac";
import { getPaymentSummary } from "./payment";

export const handoverPayloadSchema = z.object({
  lokasiSerah: z.string().trim().min(3, "Lokasi serah terima wajib diisi."),
  odometerAwal: z.coerce
    .number()
    .int()
    .min(0, "Angka odometer awal tidak valid."),
  bbmAwal: z.string().trim().min(2, "Level BBM awal wajib dipilih."),
  catatanAwal: z.string().trim().max(1000).optional(),
  perlengkapan: z.record(z.string(), z.boolean()),
  checklist: z
    .array(
      z.object({
        bagianKendaraan: z.string().min(1),
        kondisi: z.nativeEnum(StatusKondisiItem),
        catatan: z.string().trim().optional(),
      })
    )
    .min(1, "Checklist kondisi kendaraan wajib diisi."),
  persetujuanPenyewa: z.boolean().refine((v) => v === true, {
    message: "Konfirmasi persetujuan penyewa wajib dicentang.",
  }),
  persetujuanPetugas: z.boolean().refine((v) => v === true, {
    message: "Konfirmasi persetujuan petugas wajib dicentang.",
  }),
  tandaTanganPenyewa: z
    .string()
    .min(20, "Tanda tangan elektronik penyewa wajib diisi."),
  tandaTanganPetugas: z
    .string()
    .min(20, "Tanda tangan elektronik petugas wajib diisi."),
});

export interface UploadedPhotoInput {
  jenisFoto: JenisFotoInspeksi;
  buffer: Buffer;
  originalName: string;
  keterangan?: string;
}

export async function checkHandoverEligibility(rentalId: string) {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: {
      booking: {
        include: {
          customer: true,
          kendaraan: true,
        },
      },
      serahTerima: true,
    },
  });

  if (!rental) {
    throw new HttpError(404, "Transaksi rental tidak ditemukan.");
  }

  const paymentSummary = await getPaymentSummary(rental.bookingId);
  const reasons: string[] = [];

  if (rental.serahTerima) {
    reasons.push("Serah terima awal sudah tercatat dan dikunci.");
  }
  if (rental.statusRental !== StatusRental.MENUNGGU_SERAH_TERIMA) {
    reasons.push(`Status rental saat ini adalah ${rental.statusRental}.`);
  }
  // U-04 & KF-07: Verifikasi penyewa wajib DISETUJUI
  if (rental.booking.customer.statusVerifikasi !== StatusVerifikasi.DISETUJUI) {
    reasons.push(
      `Verifikasi penyewa belum disetujui (status saat ini: ${rental.booking.customer.statusVerifikasi}).`
    );
  }
  // AB-05, UAT-PAY-03 & U-06: Pembayaran wajib LUNAS sebelum serah terima
  if (!paymentSummary.isPaidInFull) {
    reasons.push(
      `Pembayaran belum lunas. Sisa tagihan yang harus diverifikasi Admin: Rp${paymentSummary.sisaPelunasan.toLocaleString("id-ID")}.`
    );
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    rental,
    paymentSummary,
  };
}

export async function assertInitialInspectionImmutable(rentalId: string) {
  const existing = await prisma.serahTerima.findUnique({
    where: { rentalId },
    select: { id: true, lockedAt: true },
  });
  if (existing?.lockedAt) {
    throw new HttpError(
      409,
      "Pemeriksaan dan foto kondisi awal sudah dikunci serta tidak dapat ditimpa atau dihapus.",
      "IMMUTABLE_INITIAL_INSPECTION"
    );
  }
}

export async function createInitialHandover(params: {
  adminUserId: string;
  rentalId: string;
  payload: z.infer<typeof handoverPayloadSchema>;
  photos: UploadedPhotoInput[];
}) {
  // Validasi hard gate dulu sebelum menyimpan berkas apa pun
  const eligibility = await checkHandoverEligibility(params.rentalId);
  if (!eligibility.eligible) {
    throw new HttpError(
      422,
      `Serah terima diblokir: ${eligibility.reasons.join(" ")}`,
      "HANDOVER_BLOCKED"
    );
  }

  const data = handoverPayloadSchema.parse(params.payload);

  if (!params.photos || params.photos.length === 0) {
    throw new HttpError(
      400,
      "Minimal 1 foto kondisi awal kendaraan wajib dilampirkan."
    );
  }

  // Simpan foto & e-signature ke private storage (validasi magic bytes terjadi di sini)
  const savedPhotos = await Promise.all(
    params.photos.map(async (photo) => {
      const saved = await savePrivateFile(photo.buffer, "inspections", {
        allowPdf: false,
        originalName: photo.originalName,
      });
      return {
        jenisFoto: photo.jenisFoto,
        filePath: saved.relativePath,
        mimeType: saved.mimeType,
        keterangan: photo.keterangan ?? null,
      };
    })
  );

  const savedRenterSig = await savePrivateSignature(data.tandaTanganPenyewa);
  const savedOfficerSig = await savePrivateSignature(data.tandaTanganPetugas);

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const serahTerima = await tx.serahTerima.create({
      data: {
        rentalId: params.rentalId,
        nomorBeritaAcara: generateCode("BAST"),
        petugasId: params.adminUserId,
        tanggalSerah: now,
        lokasiSerah: data.lokasiSerah,
        odometerAwal: data.odometerAwal,
        bbmAwal: data.bbmAwal,
        perlengkapanJson: data.perlengkapan,
        catatanAwal: data.catatanAwal || null,
        persetujuanPenyewa: true,
        persetujuanPenyewaAt: now,
        tandaTanganPenyewaPath: savedRenterSig.relativePath,
        persetujuanPetugas: true,
        persetujuanPetugasAt: now,
        tandaTanganPetugasPath: savedOfficerSig.relativePath,
        lockedAt: now,
      },
    });

    await tx.kondisiKendaraan.createMany({
      data: data.checklist.map((item) => ({
        rentalId: params.rentalId,
        tahap: TahapInspeksi.AWAL,
        bagianKendaraan: item.bagianKendaraan,
        kondisi: item.kondisi,
        catatan: item.catatan || null,
        createdById: params.adminUserId,
      })),
    });

    await tx.dokumentasiKendaraan.createMany({
      data: savedPhotos.map((p) => ({
        rentalId: params.rentalId,
        tahap: TahapInspeksi.AWAL,
        jenisFoto: p.jenisFoto,
        filePath: p.filePath,
        mimeType: p.mimeType,
        uploadedById: params.adminUserId,
        keterangan: p.keterangan,
      })),
    });

    const updatedRental = await tx.rental.update({
      where: { id: params.rentalId },
      data: { statusRental: StatusRental.AKTIF },
    });

    await tx.kendaraan.update({
      where: { id: eligibility.rental.booking.kendaraanId },
      data: { statusKendaraan: StatusKendaraan.DISEWA },
    });

    await recordAuditLog(
      {
        userId: params.adminUserId,
        entityType: "Rental",
        entityId: params.rentalId,
        action: "COMPLETE_HANDOVER",
        oldStatus: StatusRental.MENUNGGU_SERAH_TERIMA,
        newStatus: StatusRental.AKTIF,
        note: `Serah terima ${serahTerima.nomorBeritaAcara} selesai (Odometer: ${data.odometerAwal} km, BBM: ${data.bbmAwal}, e-signature lengkap).`,
      },
      tx
    );

    return { serahTerima, rental: updatedRental };
  });
}
