import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";
import { updateCustomerProfile } from "@/lib/services/verification";

export async function GET() {
  try {
    const user = await requireAuth();
    if (!user.customerId) {
      return NextResponse.json({ user, customer: null });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: user.customerId },
      include: {
        dokumen: { orderBy: { tanggalUpload: "desc" } },
        riwayatVerifikasi: {
          orderBy: { tanggalVerifikasi: "desc" },
          include: { verifiedBy: { select: { namaUser: true } } },
        },
      },
    });

    return NextResponse.json({ user, customer });
  } catch (err) {
    return apiError(err);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireAuth();
    if (!user.customerId) {
      throw new HttpError(403, "Akun ini tidak memiliki profil penyewa.");
    }
    const body = await request.json();
    const updated = await updateCustomerProfile(user.id, user.customerId, body);
    return NextResponse.json({
      message: "Profil penyewa berhasil diperbarui.",
      customer: updated,
    });
  } catch (err) {
    return apiError(err);
  }
}
