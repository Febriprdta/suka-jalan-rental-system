import { NextResponse } from "next/server";
import { StatusBooking } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { searchTransactionHistory } from "@/lib/services/report";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || undefined;
    const statusRaw = searchParams.get("status") as StatusBooking | null;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const history = await searchTransactionHistory({
      query,
      statusBooking:
        statusRaw && Object.values(StatusBooking).includes(statusRaw)
          ? statusRaw
          : undefined,
      startDate,
      endDate,
    });

    return NextResponse.json({ history });
  } catch (err) {
    return apiError(err);
  }
}
