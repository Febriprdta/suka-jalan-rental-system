import { StatusBooking, StatusKendaraan, StatusRental } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import {
  DEFAULT_DEPOSIT_AMOUNT,
  DP_PERCENTAGE,
  MIN_RENTAL_HOURS,
} from "../constants";
import { generateCode } from "../format";
import { recordAuditLog } from "../audit";
import { HttpError } from "../rbac";

export const createBookingSchema = z.object({
  kendaraanId: z.string().min(1, "Unit kendaraan wajib dipilih."),
  tanggalMulai: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Tanggal & waktu mulai rental tidak valid.",
  }),
  tanggalSelesai: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Tanggal & waktu selesai rental tidak valid.",
  }),
  catatan: z.string().trim().max(500).optional(),
});

const ACTIVE_BOOKING_STATUSES: StatusBooking[] = [
  StatusBooking.DIAJUKAN,
  StatusBooking.MENUNGGU_DP,
  StatusBooking.DIKONFIRMASI,
];

const ACTIVE_RENTAL_STATUSES: StatusRental[] = [
  StatusRental.MENUNGGU_SERAH_TERIMA,
  StatusRental.AKTIF,
  StatusRental.MENUNGGU_PEMERIKSAAN_KEMBALI,
];

export async function createBooking(params: {
  userId: string;
  customerId: string;
  payload: z.infer<typeof createBookingSchema>;
}) {
  const data = createBookingSchema.parse(params.payload);
  const start = new Date(data.tanggalMulai);
  const end = new Date(data.tanggalSelesai);

  const diffMs = end.getTime() - start.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  // AB-01 & UAT-BOOK-02: Durasi minimal 24 jam
  if (diffHours < MIN_RENTAL_HOURS) {
    throw new HttpError(
      422,
      `Durasi minimal rental lepas kunci adalah ${MIN_RENTAL_HOURS} jam (1 hari). Silakan sesuaikan periode sewa.`,
      "MIN_DURATION_VIOLATION"
    );
  }

  return prisma.$transaction(async (tx) => {
    const vehicle = await tx.kendaraan.findUnique({
      where: { id: data.kendaraanId },
      include: { kategori: true },
    });

    if (!vehicle) {
      throw new HttpError(404, "Kendaraan tidak ditemukan.");
    }

    if (vehicle.statusKendaraan === StatusKendaraan.PERAWATAN) {
      throw new HttpError(
        422,
        "Kendaraan sedang dalam status perawatan dan tidak dapat dibooking.",
        "VEHICLE_IN_MAINTENANCE"
      );
    }

    // UAT-BOOK-02 & U-05: Cek tumpang tindih dengan booking aktif atau rental aktif
    const overlapping = await tx.booking.findFirst({
      where: {
        kendaraanId: data.kendaraanId,
        OR: [
          { statusBooking: { in: ACTIVE_BOOKING_STATUSES } },
          { rental: { statusRental: { in: ACTIVE_RENTAL_STATUSES } } },
        ],
        AND: [
          { tanggalMulai: { lt: end } },
          { tanggalSelesai: { gt: start } },
        ],
      },
      select: { id: true, kodeBooking: true, tanggalMulai: true, tanggalSelesai: true },
    });

    if (overlapping) {
      throw new HttpError(
        409,
        `Jadwal bertabrakan dengan booking aktif (${overlapping.kodeBooking}). Kendaraan tidak menerima booking tumpang tindih; silakan pilih jadwal atau unit lain.`,
        "SCHEDULE_CONFLICT"
      );
    }

    const durasiHari = Math.ceil(diffHours / 24);
    const totalKesepakatan = durasiHari * vehicle.hargaHarian;
    const nominalDpWajib = Math.round(totalKesepakatan * DP_PERCENTAGE);
    const nominalDepositWajib =
      vehicle.nominalDeposit ??
      vehicle.kategori.defaultDeposit ??
      DEFAULT_DEPOSIT_AMOUNT;

    const booking = await tx.booking.create({
      data: {
        kodeBooking: generateCode("SJI-BK"),
        customerId: params.customerId,
        kendaraanId: data.kendaraanId,
        tanggalMulai: start,
        tanggalSelesai: end,
        durasiHari,
        totalKesepakatan,
        nominalDpWajib,
        nominalDepositWajib,
        statusBooking: StatusBooking.MENUNGGU_DP,
        catatan: data.catatan || null,
      },
      include: {
        kendaraan: { include: { kategori: true } },
        customer: true,
      },
    });

    await recordAuditLog(
      {
        userId: params.userId,
        entityType: "Booking",
        entityId: booking.id,
        action: "CREATE_BOOKING",
        oldStatus: null,
        newStatus: booking.statusBooking,
        note: `Booking ${booking.kodeBooking} untuk ${vehicle.nomorPolisi} selama ${durasiHari} hari.`,
      },
      tx
    );

    return booking;
  });
}

export async function cancelBooking(params: {
  userId: string;
  bookingId: string;
  alasan?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: params.bookingId },
      include: { rental: true, kendaraan: true },
    });

    if (!booking) {
      throw new HttpError(404, "Booking tidak ditemukan.");
    }

    if (
      booking.rental &&
      booking.rental.statusRental === StatusRental.AKTIF
    ) {
      throw new HttpError(
        422,
        "Booking yang sudah masuk tahap rental aktif tidak dapat dibatalkan."
      );
    }

    const oldStatus = booking.statusBooking;

    const updated = await tx.booking.update({
      where: { id: params.bookingId },
      data: {
        statusBooking: StatusBooking.DIBATALKAN,
        catatan: params.alasan
          ? `${booking.catatan ? booking.catatan + " | " : ""}Dibatalkan: ${params.alasan}`
          : booking.catatan,
      },
    });

    if (booking.rental) {
      await tx.rental.update({
        where: { id: booking.rental.id },
        data: { statusRental: StatusRental.DITUTUP },
      });
    }

    // Cek apakah kendaraan masih memiliki booking terkonfirmasi lain
    const otherActive = await tx.booking.count({
      where: {
        kendaraanId: booking.kendaraanId,
        id: { not: booking.id },
        statusBooking: StatusBooking.DIKONFIRMASI,
      },
    });

    if (
      otherActive === 0 &&
      booking.kendaraan.statusKendaraan === StatusKendaraan.DIPESAN
    ) {
      await tx.kendaraan.update({
        where: { id: booking.kendaraanId },
        data: { statusKendaraan: StatusKendaraan.TERSEDIA },
      });
    }

    await recordAuditLog(
      {
        userId: params.userId,
        entityType: "Booking",
        entityId: booking.id,
        action: "CANCEL_BOOKING",
        oldStatus,
        newStatus: StatusBooking.DIBATALKAN,
        note: params.alasan || "Booking dibatalkan.",
      },
      tx
    );

    return updated;
  });
}
