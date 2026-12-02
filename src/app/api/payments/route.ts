import { NextResponse } from "next/server";
import { JenisPembayaran, MetodePembayaran } from "@prisma/client";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { assertCanAccessCustomer, HttpError, isAdmin } from "@/lib/rbac";
import { apiError } from "@/lib/api-response";
import { submitPayment } from "@/lib/services/payment";

export async function GET() {
  try {
    const user = await requireAuth();
    const where = isAdmin(user)
      ? undefined
      : { booking: { customerId: user.customerId ?? "__none__" } };

    const payments = await prisma.pembayaran.findMany({
      where,
      orderBy: { tanggalPembayaran: "desc" },
      include: {
        booking: {
          include: {
            customer: { select: { id: true, namaLengkap: true, kodeCustomer: true } },
            kendaraan: { select: { merk: true, tipe: true, nomorPolisi: true } },
            rental: { select: { id: true, kodeRental: true, statusRental: true } },
          },
        },
        verifiedBy: { select: { namaUser: true } },
      },
    });

    return NextResponse.json({ payments });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const formData = await request.formData();

    const bookingId = String(formData.get("bookingId") ?? "");
    const jenisPembayaran = String(formData.get("jenisPembayaran") ?? "") as JenisPembayaran;
    const metodePembayaran = String(
      formData.get("metodePembayaran") ?? MetodePembayaran.TRANSFER_BANK
    ) as MetodePembayaran;
    const jumlahBayar = Number(formData.get("jumlahBayar") ?? 0);
    const keterangan = formData.get("keterangan")
      ? String(formData.get("keterangan"))
      : undefined;
    const proofFile = formData.get("bukti");

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new HttpError(404, "Booking tidak ditemukan.");

    assertCanAccessCustomer(user, booking.customerId);

    let proofBuffer: Buffer | null = null;
    let proofOriginalName: string | undefined;
    if (proofFile instanceof File && proofFile.size > 0) {
      proofBuffer = Buffer.from(await proofFile.arrayBuffer());
      proofOriginalName = proofFile.name;
    }

    const payment = await submitPayment({
      userId: user.id,
      payload: {
        bookingId,
        jenisPembayaran,
        metodePembayaran,
        jumlahBayar,
        keterangan,
      },
      proofBuffer,
      proofOriginalName,
    });

    return NextResponse.json(
      {
        message: "Bukti pembayaran berhasil dicatat dan menunggu verifikasi Admin.",
        payment,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err);
  }
}
