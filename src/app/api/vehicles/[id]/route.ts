import { NextResponse } from "next/server";
import {
  BahanBakar,
  StatusBooking,
  StatusKendaraan,
  Transmisi,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

const updateVehicleSchema = z.object({
  kategoriId: z.string().min(1).optional(),
  merk: z.string().trim().min(2).optional(),
  tipe: z.string().trim().min(2).optional(),
  tahun: z.coerce.number().int().min(2000).max(2035).optional(),
  nomorPolisi: z
    .string()
    .trim()
    .min(4)
    .transform((v) => v.toUpperCase())
    .optional(),
  warna: z.string().trim().min(2).optional(),
  jumlahKursi: z.coerce.number().int().min(2).max(20).optional(),
  transmisi: z.nativeEnum(Transmisi).optional(),
  bahanBakar: z.nativeEnum(BahanBakar).optional(),
  hargaHarian: z.coerce.number().int().positive().optional(),
  nominalDeposit: z.coerce.number().int().min(0).nullable().optional(),
  statusKendaraan: z.nativeEnum(StatusKendaraan).optional(),
  keterangan: z.string().trim().max(500).nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const vehicle = await prisma.kendaraan.findUnique({
      where: { id },
      include: {
        kategori: true,
        bookings: {
          where: {
            statusBooking: {
              in: [
                StatusBooking.DIAJUKAN,
                StatusBooking.MENUNGGU_DP,
                StatusBooking.DIKONFIRMASI,
              ],
            },
            tanggalSelesai: { gte: new Date() },
          },
          orderBy: { tanggalMulai: "asc" },
          select: {
            id: true,
            tanggalMulai: true,
            tanggalSelesai: true,
            statusBooking: true,
          },
        },
        maintenances: {
          orderBy: { tanggalPerawatan: "desc" },
          take: 5,
        },
      },
    });

    if (!vehicle) {
      throw new HttpError(404, "Unit kendaraan tidak ditemukan.");
    }

    return NextResponse.json({ vehicle });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const data = updateVehicleSchema.parse(body);

    const existing = await prisma.kendaraan.findUnique({ where: { id } });
    if (!existing) {
      throw new HttpError(404, "Unit kendaraan tidak ditemukan.");
    }

    const updated = await prisma.kendaraan.update({
      where: { id },
      data,
      include: { kategori: true },
    });

    await recordAuditLog({
      userId: admin.id,
      entityType: "Kendaraan",
      entityId: id,
      action: "UPDATE_VEHICLE",
      oldStatus: existing.statusKendaraan,
      newStatus: updated.statusKendaraan,
      note: `Perbarui data unit ${updated.nomorPolisi}.`,
    });

    return NextResponse.json({ vehicle: updated });
  } catch (err) {
    return apiError(err);
  }
}
