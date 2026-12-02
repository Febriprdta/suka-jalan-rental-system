import { NextResponse } from "next/server";
import { JenisDokumen } from "@prisma/client";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";
import { uploadCustomerDocument } from "@/lib/services/verification";

export async function GET() {
  try {
    const user = await requireAuth();
    if (!user.customerId) {
      return NextResponse.json({ dokumen: [] });
    }
    const dokumen = await prisma.dokumenPenyewa.findMany({
      where: { customerId: user.customerId },
      orderBy: { tanggalUpload: "desc" },
    });
    return NextResponse.json({ dokumen });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (!user.customerId) {
      throw new HttpError(403, "Hanya akun penyewa yang dapat mengunggah dokumen.");
    }

    const formData = await request.formData();
    const jenisRaw = String(formData.get("jenisDokumen") ?? "");
    const nomorDokumen = formData.get("nomorDokumen")
      ? String(formData.get("nomorDokumen")).trim()
      : null;
    const file = formData.get("file");

    if (!Object.values(JenisDokumen).includes(jenisRaw as JenisDokumen)) {
      throw new HttpError(400, "Jenis dokumen tidak valid.");
    }

    if (!(file instanceof File)) {
      throw new HttpError(400, "Berkas dokumen wajib dipilih.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadCustomerDocument({
      userId: user.id,
      customerId: user.customerId,
      jenisDokumen: jenisRaw as JenisDokumen,
      nomorDokumen,
      buffer,
      originalName: file.name || "dokumen",
    });

    return NextResponse.json(
      {
        message: "Dokumen identitas berhasil diunggah dan berstatus menunggu pemeriksaan.",
        ...result,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err);
  }
}
