import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import {
  getPaymentSettings,
  updatePaymentSettings,
} from "@/lib/services/payment-settings";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getPaymentSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return apiError(err);
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const settings = await updatePaymentSettings(admin.id, body);
    return NextResponse.json({
      message:
        "Kustomisasi laman pembayaran dan alamat pembayaran berhasil disimpan.",
      settings,
    });
  } catch (err) {
    return apiError(err);
  }
}
