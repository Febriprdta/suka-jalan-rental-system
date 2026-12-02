import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { verifyPayment } from "@/lib/services/payment";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();

    const result = await verifyPayment({
      adminUserId: admin.id,
      paymentId: id,
      payload: body,
    });

    return NextResponse.json({
      message: "Status verifikasi pembayaran berhasil diperbarui.",
      ...result,
    });
  } catch (err) {
    return apiError(err);
  }
}
