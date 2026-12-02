import {
  JenisPembayaran,
  StatusBooking,
  StatusKendaraan,
  StatusPembayaran,
  StatusRental,
  StatusVerifikasi,
} from "@prisma/client";
import { prisma } from "../db";

export async function getAdminDashboardStats() {
  const [
    pendingVerifications,
    pendingPayments,
    activeRentals,
    waitingHandover,
    vehicleCounts,
    recentBookings,
    recentAudits,
  ] = await Promise.all([
    prisma.customer.count({
      where: { statusVerifikasi: StatusVerifikasi.MENUNGGU },
    }),
    prisma.pembayaran.count({
      where: { statusPembayaran: StatusPembayaran.MENUNGGU_VERIFIKASI },
    }),
    prisma.rental.count({
      where: { statusRental: StatusRental.AKTIF },
    }),
    prisma.rental.count({
      where: { statusRental: StatusRental.MENUNGGU_SERAH_TERIMA },
    }),
    prisma.kendaraan.groupBy({
      by: ["statusKendaraan"],
      _count: { _all: true },
    }),
    prisma.booking.findMany({
      take: 6,
      orderBy: { tanggalBooking: "desc" },
      include: {
        customer: { select: { namaLengkap: true, statusVerifikasi: true } },
        kendaraan: { select: { merk: true, tipe: true, nomorPolisi: true } },
        rental: { select: { id: true, kodeRental: true, statusRental: true } },
      },
    }),
    prisma.auditLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { namaUser: true } } },
    }),
  ]);

  const fleetStatus: Record<StatusKendaraan, number> = {
    TERSEDIA: 0,
    DIPESAN: 0,
    DISEWA: 0,
    PERAWATAN: 0,
  };

  for (const row of vehicleCounts) {
    fleetStatus[row.statusKendaraan] = row._count._all;
  }

  return {
    pendingVerifications,
    pendingPayments,
    activeRentals,
    waitingHandover,
    fleetStatus,
    recentBookings,
    recentAudits,
  };
}

export async function searchTransactionHistory(filters: {
  query?: string;
  statusBooking?: StatusBooking;
  startDate?: string;
  endDate?: string;
}) {
  const q = filters.query?.trim();

  return prisma.booking.findMany({
    where: {
      ...(filters.statusBooking ? { statusBooking: filters.statusBooking } : {}),
      ...(filters.startDate || filters.endDate
        ? {
            tanggalBooking: {
              ...(filters.startDate ? { gte: new Date(filters.startDate) } : {}),
              ...(filters.endDate
                ? { lte: new Date(filters.endDate + "T23:59:59.999Z") }
                : {}),
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { kodeBooking: { contains: q, mode: "insensitive" } },
              {
                customer: {
                  namaLengkap: { contains: q, mode: "insensitive" },
                },
              },
              {
                customer: {
                  kodeCustomer: { contains: q, mode: "insensitive" },
                },
              },
              {
                kendaraan: {
                  nomorPolisi: { contains: q, mode: "insensitive" },
                },
              },
              {
                kendaraan: {
                  merk: { contains: q, mode: "insensitive" },
                },
              },
              {
                kendaraan: {
                  tipe: { contains: q, mode: "insensitive" },
                },
              },
              {
                rental: {
                  kodeRental: { contains: q, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { tanggalBooking: "desc" },
    include: {
      customer: {
        select: {
          id: true,
          kodeCustomer: true,
          namaLengkap: true,
          nomorHp: true,
          statusVerifikasi: true,
        },
      },
      kendaraan: {
        select: {
          id: true,
          merk: true,
          tipe: true,
          nomorPolisi: true,
          statusKendaraan: true,
        },
      },
      rental: {
        include: {
          serahTerima: { select: { nomorBeritaAcara: true, tanggalSerah: true } },
          pengembalian: {
            select: {
              tanggalKembali: true,
              statusKondisiAkhir: true,
              denda: true,
            },
          },
        },
      },
      pembayaran: {
        select: {
          id: true,
          jenisPembayaran: true,
          jumlahBayar: true,
          statusPembayaran: true,
        },
      },
    },
  });
}

export async function getOperationalReport(params: {
  startDate?: string;
  endDate?: string;
}) {
  const dateFilter =
    params.startDate || params.endDate
      ? {
          gte: params.startDate ? new Date(params.startDate) : undefined,
          lte: params.endDate
            ? new Date(params.endDate + "T23:59:59.999Z")
            : undefined,
        }
      : undefined;

  const [bookings, validPayments] = await Promise.all([
    prisma.booking.findMany({
      where: dateFilter ? { tanggalBooking: dateFilter } : undefined,
      include: {
        customer: { select: { namaLengkap: true } },
        kendaraan: { select: { merk: true, tipe: true, nomorPolisi: true } },
        rental: {
          select: {
            kodeRental: true,
            statusRental: true,
            biayaTambahan: true,
            totalBiaya: true,
          },
        },
      },
      orderBy: { tanggalBooking: "desc" },
    }),
    prisma.pembayaran.findMany({
      where: {
        statusPembayaran: StatusPembayaran.VALID,
        jenisPembayaran: {
          in: [
            JenisPembayaran.DP,
            JenisPembayaran.PELUNASAN,
            JenisPembayaran.DENDA_KERUSAKAN,
          ],
        },
        ...(dateFilter ? { verifiedAt: dateFilter } : {}),
      },
    }),
  ]);

  const totalPendapatan = validPayments.reduce(
    (sum, p) => sum + p.jumlahBayar,
    0
  );

  const countByStatus = {
    total: bookings.length,
    dikonfirmasi: bookings.filter(
      (b) => b.statusBooking === StatusBooking.DIKONFIRMASI
    ).length,
    selesai: bookings.filter((b) => b.statusBooking === StatusBooking.SELESAI)
      .length,
    dibatalkan: bookings.filter(
      (b) => b.statusBooking === StatusBooking.DIBATALKAN
    ).length,
  };

  return {
    periode:
      params.startDate || params.endDate
        ? `${params.startDate ?? "Awal"} s.d. ${params.endDate ?? "Sekarang"}`
        : "Seluruh Periode",
    totalPendapatan,
    countByStatus,
    bookings,
  };
}
