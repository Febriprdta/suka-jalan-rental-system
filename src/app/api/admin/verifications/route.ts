import { NextResponse } from "next/server";
import { StatusVerifikasi } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as StatusVerifikasi | null;

    const customers = await prisma.customer.findMany({
      where:
        status && Object.values(StatusVerifikasi).includes(status)
          ? { statusVerifikasi: status }
          : undefined,
      orderBy: [{ updatedAt: "desc" }],
      include: {
        user: { select: { email: true } },
        dokumen: { orderBy: { tanggalUpload: "desc" } },
        riwayatVerifikasi: {
          take: 1,
          orderBy: { tanggalVerifikasi: "desc" },
          include: { verifiedBy: { select: { namaUser: true } } },
        },
      },
    });

    return NextResponse.json({ customers });
  } catch (err) {
    return apiError(err);
  }
}
