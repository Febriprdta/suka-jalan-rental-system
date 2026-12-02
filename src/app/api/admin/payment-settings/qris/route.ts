import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { savePublicQrisPhoto } from "@/lib/public-storage";
import { updatePaymentQrisImage } from "@/lib/services/payment-settings";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const fd = await request.formData();
    const file = fd.get("qris");
    if (!(file instanceof File) || file.size === 0) {
      throw new HttpError(400, "Silakan pilih berkas gambar QRIS (JPG/PNG).");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await savePublicQrisPhoto(buffer, file.name);
    const settings = await updatePaymentQrisImage(admin.id, saved.publicUrl);

    return NextResponse.json({
      message: "Gambar QRIS berhasil diunggah ke laman checkout.",
      settings,
    });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE() {
  try {
    const admin = await requireAdmin();
    const settings = await updatePaymentQrisImage(admin.id, null);
    return NextResponse.json({
      message: "Gambar QRIS berhasil dihapus dari laman checkout.",
      settings,
    });
  } catch (err) {
    return apiError(err);
  }
}
