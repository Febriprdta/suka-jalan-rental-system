import {
  JenisPembayaran,
  MetodePembayaran,
  Prisma,
  StatusBooking,
  StatusDeposit,
  StatusKendaraan,
  StatusPembayaran,
  StatusRental,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { recordAuditLog } from "../audit";
import { generateCode } from "../format";
import { savePrivateFile } from "../file-storage";
import { HttpError } from "../rbac";

export const submitPaymentSchema = z.object({
  bookingId: z.string().min(1, "Booking wajib dipilih."),
  jenisPembayaran: z.nativeEnum(JenisPembayaran),
  metodePembayaran: z
    .nativeEnum(MetodePembayaran)
    .default(MetodePembayaran.TRANSFER_BANK),
  jumlahBayar: z.coerce
    .number()
    .int()
    .positive("Nominal pembayaran harus lebih dari 0."),
  keterangan: z.string().trim().max(400).optional(),
});

export const verifyPaymentSchema = z
  .object({
    statusPembayaran: z.enum([StatusPembayaran.VALID, StatusPembayaran.DITOLAK]),
    alasanPenolakan: z.string().trim().optional().default(""),
  })
  .refine(
    (data) => {
      if (
        data.statusPembayaran === StatusPembayaran.DITOLAK &&
        data.alasanPenolakan.trim().length < 3
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Alasan penolakan wajib diisi saat menandai pembayaran tidak valid.",
      path: ["alasanPenolakan"],
    }
  );

export interface PaymentSummary {
  totalKesepakatan: number;
  nominalDpWajib: number;
  nominalDepositWajib: number;
  totalDpValid: number;
  totalPelunasanValid: number;
  totalRentalPaidValid: number;
  totalDepositValid: number;
  sisaPelunasan: number;
  isDpFulfilled: boolean;
  isPaidInFull: boolean;
  isDepositReceived: boolean;
}

export async function getPaymentSummary(
  bookingId: string,
  tx?: Prisma.TransactionClient
): Promise<PaymentSummary> {
  const client = tx ?? prisma;
  const booking = await client.booking.findUnique({
    where: { id: bookingId },
    include: { pembayaran: true },
  });

  if (!booking) {
    throw new HttpError(404, "Booking tidak ditemukan.");
  }

  let totalDpValid = 0;
  let totalPelunasanValid = 0;
  let totalDepositValid = 0;

  for (const p of booking.pembayaran) {
    if (p.statusPembayaran !== StatusPembayaran.VALID) continue;
    if (p.jenisPembayaran === JenisPembayaran.DP) {
      totalDpValid += p.jumlahBayar;
    } else if (p.jenisPembayaran === JenisPembayaran.PELUNASAN) {
      totalPelunasanValid += p.jumlahBayar;
    } else if (p.jenisPembayaran === JenisPembayaran.DEPOSIT) {
      totalDepositValid += p.jumlahBayar;
    }
  }

  const totalRentalPaidValid = totalDpValid + totalPelunasanValid;
  const sisaPelunasan = Math.max(0, booking.totalKesepakatan - totalRentalPaidValid);

  return {
    totalKesepakatan: booking.totalKesepakatan,
    nominalDpWajib: booking.nominalDpWajib,
    nominalDepositWajib: booking.nominalDepositWajib,
    totalDpValid,
    totalPelunasanValid,
    totalRentalPaidValid,
    totalDepositValid,
    sisaPelunasan,
    isDpFulfilled: totalRentalPaidValid >= booking.nominalDpWajib,
    isPaidInFull: totalRentalPaidValid >= booking.totalKesepakatan,
    isDepositReceived: totalDepositValid >= booking.nominalDepositWajib,
  };
}

export async function submitPayment(params: {
  userId: string;
  payload: z.infer<typeof submitPaymentSchema>;
  proofBuffer?: Buffer | null;
  proofOriginalName?: string;
}) {
  const data = submitPaymentSchema.parse(params.payload);

  // AB-03 & Lampiran A.F: DP wajib diawali transfer bank (dengan bukti)
  if (
    data.jenisPembayaran === JenisPembayaran.DP &&
    data.metodePembayaran === MetodePembayaran.TUNAI
  ) {
    throw new HttpError(
      422,
      "Pembayaran DP 30% wajib melalui transfer bank sesuai ketentuan mitra."
    );
  }

  let savedProof: { relativePath: string; mimeType: string } | null = null;
  if (params.proofBuffer && params.proofBuffer.length > 0) {
    savedProof = await savePrivateFile(params.proofBuffer, "payments", {
      allowPdf: true,
      originalName: params.proofOriginalName,
    });
  } else if (data.metodePembayaran === MetodePembayaran.TRANSFER_BANK) {
    throw new HttpError(
      400,
      "Bukti transfer wajib diunggah untuk pembayaran transfer bank."
    );
  }

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: data.bookingId },
      include: { rental: true },
    });

    if (!booking) {
      throw new HttpError(404, "Booking tidak ditemukan.");
    }

    if (booking.statusBooking === StatusBooking.DIBATALKAN) {
      throw new HttpError(
        422,
        "Booking yang telah dibatalkan tidak dapat menerima pembayaran."
      );
    }

    const payment = await tx.pembayaran.create({
      data: {
        bookingId: booking.id,
        rentalId: booking.rental?.id ?? null,
        jenisPembayaran: data.jenisPembayaran,
        metodePembayaran: data.metodePembayaran,
        jumlahBayar: data.jumlahBayar,
        buktiPembayaranPath: savedProof?.relativePath ?? null,
        buktiMimeType: savedProof?.mimeType ?? null,
        statusPembayaran: StatusPembayaran.MENUNGGU_VERIFIKASI,
        keterangan: data.keterangan || null,
      },
    });

    await recordAuditLog(
      {
        userId: params.userId,
        entityType: "Pembayaran",
        entityId: payment.id,
        action: "SUBMIT_PAYMENT",
        oldStatus: null,
        newStatus: payment.statusPembayaran,
        note: `Pengajuan pembayaran ${data.jenisPembayaran} sebesar Rp${data.jumlahBayar}.`,
      },
      tx
    );

    return payment;
  });
}

export async function verifyPayment(params: {
  adminUserId: string;
  paymentId: string;
  payload: z.infer<typeof verifyPaymentSchema>;
}) {
  const data = verifyPaymentSchema.parse(params.payload);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.pembayaran.findUnique({
      where: { id: params.paymentId },
      include: {
        booking: {
          include: { rental: true, kendaraan: true },
        },
      },
    });

    if (!payment) {
      throw new HttpError(404, "Data pembayaran tidak ditemukan.");
    }

    const oldStatus = payment.statusPembayaran;

    const updatedPayment = await tx.pembayaran.update({
      where: { id: payment.id },
      data: {
        statusPembayaran: data.statusPembayaran,
        alasanPenolakan:
          data.statusPembayaran === StatusPembayaran.DITOLAK
            ? data.alasanPenolakan
            : null,
        verifiedById: params.adminUserId,
        verifiedAt: new Date(),
        nomorKwitansi:
          data.statusPembayaran === StatusPembayaran.VALID
            ? payment.nomorKwitansi ?? generateCode("KWT")
            : null,
      },
    });

    const summary = await getPaymentSummary(payment.bookingId, tx);

    let rental = payment.booking.rental;

    // Jika pembayaran valid & DP 30% terpenuhi -> konfirmasi booking & buat rental
    if (data.statusPembayaran === StatusPembayaran.VALID) {
      if (
        summary.isDpFulfilled &&
        (payment.booking.statusBooking === StatusBooking.DIAJUKAN ||
          payment.booking.statusBooking === StatusBooking.MENUNGGU_DP)
      ) {
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { statusBooking: StatusBooking.DIKONFIRMASI },
        });

        if (!rental) {
          rental = await tx.rental.create({
            data: {
              kodeRental: generateCode("SJI-RNT"),
              bookingId: payment.bookingId,
              hargaRental: payment.booking.totalKesepakatan,
              nominalDeposit: payment.booking.nominalDepositWajib,
              statusDeposit: summary.isDepositReceived
                ? StatusDeposit.DITERIMA
                : StatusDeposit.BELUM_BAYAR,
              totalBiaya: payment.booking.totalKesepakatan,
              statusRental: StatusRental.MENUNGGU_SERAH_TERIMA,
            },
          });

          // Tautkan semua pembayaran pada booking ini ke rental
          await tx.pembayaran.updateMany({
            where: { bookingId: payment.bookingId },
            data: { rentalId: rental.id },
          });
        }

        if (
          payment.booking.kendaraan.statusKendaraan === StatusKendaraan.TERSEDIA
        ) {
          await tx.kendaraan.update({
            where: { id: payment.booking.kendaraanId },
            data: { statusKendaraan: StatusKendaraan.DIPESAN },
          });
        }

        await recordAuditLog(
          {
            userId: params.adminUserId,
            entityType: "Booking",
            entityId: payment.bookingId,
            action: "CONFIRM_BOOKING_VIA_DP",
            oldStatus: payment.booking.statusBooking,
            newStatus: StatusBooking.DIKONFIRMASI,
            note: `DP valid diverifikasi; rental ${rental.kodeRental} dibuat dan unit berstatus DIPESAN.`,
          },
          tx
        );
      }

      if (rental && payment.jenisPembayaran === JenisPembayaran.DEPOSIT) {
        await tx.rental.update({
          where: { id: rental.id },
          data: { statusDeposit: StatusDeposit.DITERIMA },
        });
      }
    }

    await recordAuditLog(
      {
        userId: params.adminUserId,
        entityType: "Pembayaran",
        entityId: payment.id,
        action:
          data.statusPembayaran === StatusPembayaran.VALID
            ? "APPROVE_PAYMENT"
            : "REJECT_PAYMENT",
        oldStatus,
        newStatus: data.statusPembayaran,
        note:
          data.statusPembayaran === StatusPembayaran.DITOLAK
            ? `Ditolak: ${data.alasanPenolakan}`
            : `Pembayaran ${payment.jenisPembayaran} valid (${updatedPayment.nomorKwitansi}).`,
      },
      tx
    );

    return { payment: updatedPayment, summary, rental };
  });
}
