import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { savePublicVehiclePhoto } from "@/lib/public-storage";
import { recordAuditLog } from "@/lib/audit";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;

    const existing = await prisma.kendaraan.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, "Unit kendaraan tidak ditemukan.");
    }

    const formData = await request.formData();
    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) {
      throw new HttpError(400, "Silakan pilih berkas foto JPG atau PNG.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await savePublicVehiclePhoto(buffer, file.name);

    const updated = await prisma.kendaraan.update({
      where: { id },
      data: { fotoUtama: saved.publicUrl },
      include: { kategori: true },
    });

    await recordAuditLog({
      userId: admin.id,
      entityType: "Kendaraan",
      entityId: id,
      action: "UPLOAD_VEHICLE_STOREPAGE_PHOTO",
      oldStatus: existing.statusKendaraan,
      newStatus: updated.statusKendaraan,
      note: `Penyedia jasa memperbarui foto storepage unit ${updated.nomorPolisi}.`,
    });

    return NextResponse.json(
      {
        message: `Foto storepage untuk ${updated.merk} ${updated.tipe} berhasil diperbarui.`,
        vehicle: updated,
      },
      { status: 200 }
    );
  } catch (err) {
    return apiError(err);
  }
}
