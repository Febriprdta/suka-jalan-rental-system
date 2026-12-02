import {
  StatusBooking,
  StatusDeposit,
  StatusKendaraan,
  StatusKondisiAkhir,
  StatusKondisiItem,
  StatusRental,
  TahapInspeksi,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { recordAuditLog } from "../audit";
import { savePrivateFile, savePrivateSignature } from "../file-storage";
import { HttpError } from "../rbac";
import type { UploadedPhotoInput } from "./handover";

export const returnPayloadSchema = z.object({
  tanggalKembali: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Waktu pengembalian tidak valid.",
  }),
  odometerAkhir: z.coerce
    .number()
    .int()
    .min(0, "Angka odometer akhir tidak valid."),
  bbmAkhir: z.string().trim().min(2, "Level BBM akhir wajib dipilih."),
  perlengkapanAkhir: z.record(z.string(), z.boolean()),
  checklistAkhir: z
    .array(
      z.object({
        bagianKendaraan: z.string().min(1),
        kondisi: z.nativeEnum(StatusKondisiItem),
        catatan: z.string().trim().optional(),
      })
    )
    .min(1, "Checklist kondisi akhir kendaraan wajib diisi."),
  catatanKerusakan: z.string().trim().max(1000).optional(),
  denda: z.coerce.number().int().min(0).default(0),
  tindakLanjut: z.string().trim().max(1000).optional(),
  statusDepositAkhir: z.nativeEnum(StatusDeposit).default(StatusDeposit.DIKEMBALIKAN),
  masukPerawatan: z.boolean().default(false),
  persetujuanPenyewa: z.boolean().refine((v) => v === true, {
    message: "Konfirmasi persetujuan penyewa pada pengembalian wajib dicentang.",
  }),
  persetujuanPetugas: z.boolean().refine((v) => v === true, {
    message: "Konfirmasi persetujuan petugas pada pengembalian wajib dicentang.",
  }),
  tandaTanganPenyewa: z
    .string()
    .min(20, "Tanda tangan elektronik penyewa saat pengembalian wajib diisi."),
  tandaTanganPetugas: z
    .string()
    .min(20, "Tanda tangan elektronik petugas saat pengembalian wajib diisi."),
});

export async function createReturnInspection(params: {
  adminUserId: string;
  rentalId: string;
  payload: z.infer<typeof returnPayloadSchema>;
  photos: UploadedPhotoInput[];
}) {
  const data = returnPayloadSchema.parse(params.payload);

  const rental = await prisma.rental.findUnique({
    where: { id: params.rentalId },
    include: {
      booking: true,
      serahTerima: true,
      pengembalian: true,
    },
  });

  if (!rental) {
    throw new HttpError(404, "Transaksi rental tidak ditemukan.");
  }

  if (!rental.serahTerima) {
    throw new HttpError(
      422,
      "Serah terima awal belum tercatat; pengembalian tidak dapat diproses."
    );
  }

  if (rental.pengembalian) {
    throw new HttpError(409, "Pengembalian kendaraan sudah pernah dicatat.");
  }

  if (
    rental.statusRental !== StatusRental.AKTIF &&
    rental.statusRental !== StatusRental.MENUNGGU_PEMERIKSAAN_KEMBALI
  ) {
    throw new HttpError(
      422,
      `Rental tidak dalam status aktif (status saat ini: ${rental.statusRental}).`
    );
  }

  if (data.odometerAkhir < rental.serahTerima.odometerAwal) {
    throw new HttpError(
      422,
      `Odometer akhir (${data.odometerAkhir} km) tidak boleh lebih kecil dari odometer awal (${rental.serahTerima.odometerAwal} km).`
    );
  }

  if (!params.photos || params.photos.length === 0) {
    throw new HttpError(
      400,
      "Minimal 1 foto kondisi akhir kendaraan wajib dilampirkan."
    );
  }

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

  const returnTime = new Date(data.tanggalKembali);
  const lateMs = returnTime.getTime() - rental.booking.tanggalSelesai.getTime();
  const keterlambatanJam =
    lateMs > 0 ? Math.ceil(lateMs / (1000 * 60 * 60)) : 0;

  const hasDamage =
    data.checklistAkhir.some((c) => c.kondisi !== StatusKondisiItem.BAIK) ||
    Boolean(data.catatanKerusakan && data.catatanKerusakan.trim().length > 0);

  let statusKondisiAkhir: StatusKondisiAkhir = StatusKondisiAkhir.SESUAI;
  if (hasDamage && keterlambatanJam > 0) {
    statusKondisiAkhir = StatusKondisiAkhir.KERUSAKAN_DAN_TERLAMBAT;
  } else if (hasDamage) {
    statusKondisiAkhir = StatusKondisiAkhir.ADA_KERUSAKAN;
  } else if (keterlambatanJam > 0) {
    statusKondisiAkhir = StatusKondisiAkhir.TERLAMBAT;
  }

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const pengembalian = await tx.pengembalian.create({
      data: {
        rentalId: params.rentalId,
        petugasId: params.adminUserId,
        tanggalKembali: returnTime,
        odometerAkhir: data.odometerAkhir,
        bbmAkhir: data.bbmAkhir,
        perlengkapanAkhirJson: data.perlengkapanAkhir,
        statusKondisiAkhir,
        catatanKerusakan: data.catatanKerusakan || null,
        keterlambatanJam,
        denda: data.denda,
        tindakLanjut: data.tindakLanjut || null,
        persetujuanPenyewa: true,
        persetujuanPenyewaAt: now,
        tandaTanganPenyewaPath: savedRenterSig.relativePath,
        persetujuanPetugas: true,
        persetujuanPetugasAt: now,
        tandaTanganPetugasPath: savedOfficerSig.relativePath,
      },
    });

    // UAT-KEM-01: Simpan tahap AKHIR secara terpisah (data AWAL tidak tersentuh!)
    await tx.kondisiKendaraan.createMany({
      data: data.checklistAkhir.map((item) => ({
        rentalId: params.rentalId,
        tahap: TahapInspeksi.AKHIR,
        bagianKendaraan: item.bagianKendaraan,
        kondisi: item.kondisi,
        catatan: item.catatan || null,
        createdById: params.adminUserId,
      })),
    });

    await tx.dokumentasiKendaraan.createMany({
      data: savedPhotos.map((p) => ({
        rentalId: params.rentalId,
        tahap: TahapInspeksi.AKHIR,
        jenisFoto: p.jenisFoto,
        filePath: p.filePath,
        mimeType: p.mimeType,
        uploadedById: params.adminUserId,
        keterangan: p.keterangan,
      })),
    });

    const updatedRental = await tx.rental.update({
      where: { id: params.rentalId },
      data: {
        biayaTambahan: data.denda,
        totalBiaya: rental.hargaRental + data.denda,
        statusDeposit: data.statusDepositAkhir,
        statusRental: StatusRental.DITUTUP,
      },
    });

    await tx.booking.update({
      where: { id: rental.bookingId },
      data: { statusBooking: StatusBooking.SELESAI },
    });

    const nextVehicleStatus = data.masukPerawatan
      ? StatusKendaraan.PERAWATAN
      : StatusKendaraan.TERSEDIA;

    await tx.kendaraan.update({
      where: { id: rental.booking.kendaraanId },
      data: { statusKendaraan: nextVehicleStatus },
    });

    await recordAuditLog(
      {
        userId: params.adminUserId,
        entityType: "Rental",
        entityId: params.rentalId,
        action: "COMPLETE_RETURN",
        oldStatus: rental.statusRental,
        newStatus: StatusRental.DITUTUP,
        note: `Pengembalian dicatat (Odometer akhir: ${data.odometerAkhir} km, kondisi: ${statusKondisiAkhir}, denda: Rp${data.denda}, unit -> ${nextVehicleStatus}).`,
      },
      tx
    );

    return { pengembalian, rental: updatedRental, nextVehicleStatus };
  });
}

export async function getInspectionComparison(rentalId: string) {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: {
      booking: {
        include: {
          customer: true,
          kendaraan: { include: { kategori: true } },
        },
      },
      serahTerima: { include: { petugas: { select: { namaUser: true } } } },
      pengembalian: { include: { petugas: { select: { namaUser: true } } } },
      kondisi: { orderBy: { createdAt: "asc" } },
      dokumentasi: { orderBy: { tanggalUpload: "asc" } },
    },
  });

  if (!rental) {
    throw new HttpError(404, "Transaksi rental tidak ditemukan.");
  }

  const kondisiAwal = rental.kondisi.filter((k) => k.tahap === TahapInspeksi.AWAL);
  const kondisiAkhir = rental.kondisi.filter((k) => k.tahap === TahapInspeksi.AKHIR);

  const fotoAwal = rental.dokumentasi.filter((d) => d.tahap === TahapInspeksi.AWAL);
  const fotoAkhir = rental.dokumentasi.filter((d) => d.tahap === TahapInspeksi.AKHIR);

  const akhirMap = new Map(kondisiAkhir.map((k) => [k.bagianKendaraan, k]));

  const checklistComparison = kondisiAwal.map((awal) => {
    const akhir = akhirMap.get(awal.bagianKendaraan) ?? null;
    const hasDifference =
      akhir !== null &&
      (awal.kondisi !== akhir.kondisi ||
        (awal.catatan ?? "") !== (akhir.catatan ?? ""));
    return {
      bagianKendaraan: awal.bagianKendaraan,
      awal: { kondisi: awal.kondisi, catatan: awal.catatan },
      akhir: akhir ? { kondisi: akhir.kondisi, catatan: akhir.catatan } : null,
      hasDifference,
    };
  });

  const perlengkapanAwal =
    (rental.serahTerima?.perlengkapanJson as Record<string, boolean> | null) ?? {};
  const perlengkapanAkhir =
    (rental.pengembalian?.perlengkapanAkhirJson as Record<string, boolean> | null) ??
    {};

  const perlengkapanKeys = Array.from(
    new Set([...Object.keys(perlengkapanAwal), ...Object.keys(perlengkapanAkhir)])
  );

  const perlengkapanComparison = perlengkapanKeys.map((key) => ({
    key,
    awal: Boolean(perlengkapanAwal[key]),
    akhir: rental.pengembalian ? Boolean(perlengkapanAkhir[key]) : null,
    missingAtReturn:
      Boolean(perlengkapanAwal[key]) &&
      rental.pengembalian !== null &&
      !perlengkapanAkhir[key],
  }));

  const odometerDelta =
    rental.serahTerima && rental.pengembalian
      ? rental.pengembalian.odometerAkhir - rental.serahTerima.odometerAwal
      : null;

  return {
    rental,
    odometerDelta,
    bbmChanged:
      Boolean(rental.serahTerima && rental.pengembalian) &&
      rental.serahTerima?.bbmAwal !== rental.pengembalian?.bbmAkhir,
    checklistComparison,
    perlengkapanComparison,
    fotoAwal,
    fotoAkhir,
  };
}
