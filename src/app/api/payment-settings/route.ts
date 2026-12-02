import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { getPaymentSettings } from "@/lib/services/payment-settings";

export async function GET() {
  try {
    const settings = await getPaymentSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return apiError(err);
  }
}
