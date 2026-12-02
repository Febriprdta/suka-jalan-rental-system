import { NextResponse } from "next/server";
import { StatusKendaraan } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

const createMaintenanceSchema = z.object({
  kendaraanId: z.string().min(1),
  tanggalPerawatan: z.string().refine((v) => !Number.isNaN(Date.parse(v))),
  jenisPerawatan: z.string().trim().min(3),
  biaya: z.coerce.number().int().min(0).default(0),
  keterangan: z.string().trim().optional(),
  setStatusPerawatan: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const maintenances = await prisma.maintenance.findMany({
      orderBy: { tanggalPerawatan: "desc" },
      include: {
        kendaraan: {
          select: { id: true, merk: true, tipe: true, nomorPolisi: true, statusKendaraan: true },
        },
        createdBy: { select: { namaUser: true } },
      },
    });
    return NextResponse.json({ maintenances });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const data = createMaintenanceSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.kendaraan.findUnique({
        where: { id: data.kendaraanId },
      });
      if (!vehicle) throw new HttpError(404, "Kendaraan tidak ditemukan.");

      const maintenance = await tx.maintenance.create({
        data: {
          kendaraanId: data.kendaraanId,
          tanggalPerawatan: new Date(data.tanggalPerawatan),
          jenisPerawatan: data.jenisPerawatan,
          biaya: data.biaya,
          keterangan: data.keterangan || null,
          createdById: admin.id,
        },
      });

      if (data.setStatusPerawatan) {
        await tx.kendaraan.update({
          where: { id: data.kendaraanId },
          data: { statusKendaraan: StatusKendaraan.PERAWATAN },
        });
      }

      await recordAuditLog(
        {
          userId: admin.id,
          entityType: "Maintenance",
          entityId: maintenance.id,
          action: "CREATE_MAINTENANCE",
          oldStatus: vehicle.statusKendaraan,
          newStatus: data.setStatusPerawatan
            ? StatusKendaraan.PERAWATAN
            : vehicle.statusKendaraan,
          note: `Perawatan ${data.jenisPerawatan} untuk ${vehicle.nomorPolisi}.`,
        },
        tx
      );

      return maintenance;
    });

    return NextResponse.json({ maintenance: result }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
