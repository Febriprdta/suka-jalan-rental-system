import { NextResponse } from "next/server";
import { JenisFotoInspeksi } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";
import { createReturnInspection } from "@/lib/services/return";
import type { UploadedPhotoInput } from "@/lib/services/handover";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id: rentalId } = await context.params;

    const formData = await request.formData();
    const payloadRaw = formData.get("payload");
    if (typeof payloadRaw !== "string") {
      throw new HttpError(400, "Data formulir pengembalian tidak lengkap.");
    }

    const payload = JSON.parse(payloadRaw);
    const photoFiles = formData.getAll("photos");
    const photoTypes = formData.getAll("photoTypes");

    const photos: UploadedPhotoInput[] = [];
    for (let i = 0; i < photoFiles.length; i++) {
      const file = photoFiles[i];
      if (!(file instanceof File) || file.size === 0) continue;
      const jenisRaw = String(photoTypes[i] ?? JenisFotoInspeksi.LAINNYA);
      const jenisFoto = Object.values(JenisFotoInspeksi).includes(
        jenisRaw as JenisFotoInspeksi
      )
        ? (jenisRaw as JenisFotoInspeksi)
        : JenisFotoInspeksi.LAINNYA;

      photos.push({
        jenisFoto,
        buffer: Buffer.from(await file.arrayBuffer()),
        originalName: file.name || `foto-akhir-${i + 1}.jpg`,
      });
    }

    const result = await createReturnInspection({
      adminUserId: admin.id,
      rentalId,
      payload,
      photos,
    });

    return NextResponse.json(
      {
        message: "Pengembalian dan pemeriksaan kondisi akhir berhasil disimpan.",
        ...result,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err);
  }
}
