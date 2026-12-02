import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAdmin, HttpError } from "@/lib/rbac";
import { apiError } from "@/lib/api-response";
import { createBooking } from "@/lib/services/booking";

export async function GET() {
  try {
    const user = await requireAuth();
    const where = isAdmin(user)
      ? undefined
      : { customerId: user.customerId ?? "__none__" };

    const bookings = await prisma.booking.findMany({
      where,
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
        kendaraan: { include: { kategori: true } },
        rental: {
          include: {
            serahTerima: { select: { id: true, nomorBeritaAcara: true } },
            pengembalian: { select: { id: true, statusKondisiAkhir: true } },
          },
        },
        pembayaran: { orderBy: { tanggalPembayaran: "desc" } },
      },
    });

    return NextResponse.json({ bookings });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (!user.customerId) {
      throw new HttpError(403, "Booking mandiri hanya dilakukan oleh akun Penyewa.");
    }

    const body = await request.json();
    const booking = await createBooking({
      userId: user.id,
      customerId: user.customerId,
      payload: body,
    });

    return NextResponse.json(
      {
        message: `Booking ${booking.kodeBooking} berhasil dibuat. Silakan lanjutkan pembayaran DP 30%.`,
        booking,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err);
  }
}
