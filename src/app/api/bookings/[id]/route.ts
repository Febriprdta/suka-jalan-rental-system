import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { assertCanAccessCustomer, HttpError } from "@/lib/rbac";
import { apiError } from "@/lib/api-response";
import { getPaymentSummary } from "@/lib/services/payment";
import { cancelBooking } from "@/lib/services/booking";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        kendaraan: { include: { kategori: true } },
        rental: {
          include: {
            serahTerima: { include: { petugas: { select: { namaUser: true } } } },
            pengembalian: { include: { petugas: { select: { namaUser: true } } } },
          },
        },
        pembayaran: {
          orderBy: { tanggalPembayaran: "desc" },
          include: { verifiedBy: { select: { namaUser: true } } },
        },
      },
    });

    if (!booking) {
      throw new HttpError(404, "Data booking tidak ditemukan.");
    }

    assertCanAccessCustomer(user, booking.customerId);
    const paymentSummary = await getPaymentSummary(booking.id);

    return NextResponse.json({ booking, paymentSummary });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new HttpError(404, "Booking tidak ditemukan.");

    assertCanAccessCustomer(user, booking.customerId);
    const body = await request.json().catch(() => ({}));

    const updated = await cancelBooking({
      userId: user.id,
      bookingId: id,
      alasan: typeof body.alasan === "string" ? body.alasan : undefined,
    });

    return NextResponse.json({
      message: "Booking berhasil dibatalkan.",
      booking: updated,
    });
  } catch (err) {
    return apiError(err);
  }
}
