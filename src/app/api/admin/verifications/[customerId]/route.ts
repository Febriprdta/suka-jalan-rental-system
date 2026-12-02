import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";
import { decideCustomerVerification } from "@/lib/services/verification";

export async function GET(
  _request: Request,
  context: { params: Promise<{ customerId: string }> }
) {
  try {
    await requireAdmin();
    const { customerId } = await context.params;

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        user: { select: { email: true, statusUser: true } },
        dokumen: { orderBy: { tanggalUpload: "desc" } },
        riwayatVerifikasi: {
          orderBy: { tanggalVerifikasi: "desc" },
          include: { verifiedBy: { select: { namaUser: true, email: true } } },
        },
      },
    });

    if (!customer) {
      throw new HttpError(404, "Data penyewa tidak ditemukan.");
    }

    return NextResponse.json({ customer });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ customerId: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { customerId } = await context.params;
    const body = await request.json();

    const result = await decideCustomerVerification({
      adminUserId: admin.id,
      customerId,
      payload: body,
    });

    return NextResponse.json({
      message: "Keputusan verifikasi penyewa berhasil disimpan.",
      ...result,
    });
  } catch (err) {
    return apiError(err);
  }
}
