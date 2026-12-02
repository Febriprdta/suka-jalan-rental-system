import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { apiError } from "@/lib/api-response";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ message: "Berhasil keluar dari sesi." });
  } catch (err) {
    return apiError(err);
  }
}
