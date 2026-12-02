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
import { savePublicVehiclePhoto } from "@/lib/public-storage";
import { apiError } from "@/lib/api-response";

const vehicleSchema = z.object({
  kategoriId: z.string().min(1, "Kategori wajib dipilih."),
  merk: z.string().trim().min(2, "Merk kendaraan wajib diisi."),
  tipe: z.string().trim().min(2, "Tipe kendaraan wajib diisi."),
  tahun: z.coerce.number().int().min(2000).max(2035),
  nomorPolisi: z
    .string()
    .trim()
    .min(4, "Nomor polisi wajib diisi.")
    .transform((v) => v.toUpperCase()),
  warna: z.string().trim().min(2, "Warna wajib diisi."),
  jumlahKursi: z.coerce.number().int().min(2).max(20),
  transmisi: z.nativeEnum(Transmisi),
  bahanBakar: z.nativeEnum(BahanBakar),
  hargaHarian: z.coerce.number().int().positive("Harga harian harus > 0."),
  nominalDeposit: z.coerce.number().int().min(0).nullable().optional(),
  statusKendaraan: z.nativeEnum(StatusKendaraan).default(StatusKendaraan.TERSEDIA),
  keterangan: z.string().trim().max(500).optional(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const kategoriId = searchParams.get("kategoriId") || undefined;
    const status = searchParams.get("status") as StatusKendaraan | null;
    const search = searchParams.get("q")?.trim();

    const vehicles = await prisma.kendaraan.findMany({
      where: {
        ...(kategoriId ? { kategoriId } : {}),
        ...(status && Object.values(StatusKendaraan).includes(status)
          ? { statusKendaraan: status }
          : {}),
        ...(search
          ? {
              OR: [
                { merk: { contains: search, mode: "insensitive" } },
                { tipe: { contains: search, mode: "insensitive" } },
                { nomorPolisi: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ statusKendaraan: "asc" }, { merk: "asc" }],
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
      },
    });

    return NextResponse.json({ vehicles });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const contentType = request.headers.get("content-type") ?? "";

    let rawBody: Record<string, unknown>;
    let fotoUtama: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      rawBody = {
        kategoriId: String(fd.get("kategoriId") ?? ""),
        merk: String(fd.get("merk") ?? ""),
        tipe: String(fd.get("tipe") ?? ""),
        tahun: fd.get("tahun"),
        nomorPolisi: String(fd.get("nomorPolisi") ?? ""),
        warna: String(fd.get("warna") ?? ""),
        jumlahKursi: fd.get("jumlahKursi"),
        transmisi: String(fd.get("transmisi") ?? "OTOMATIS"),
        bahanBakar: String(fd.get("bahanBakar") ?? "BENSIN"),
        hargaHarian: fd.get("hargaHarian"),
        nominalDeposit: fd.get("nominalDeposit")
          ? Number(fd.get("nominalDeposit"))
          : null,
        keterangan: fd.get("keterangan") ? String(fd.get("keterangan")) : undefined,
      };

      const photo = fd.get("photo");
      if (photo instanceof File && photo.size > 0) {
        const saved = await savePublicVehiclePhoto(
          Buffer.from(await photo.arrayBuffer()),
          photo.name
        );
        fotoUtama = saved.publicUrl;
      }
    } else {
      rawBody = await request.json();
    }

    const data = vehicleSchema.parse(rawBody);

    const vehicle = await prisma.kendaraan.create({
      data: {
        ...data,
        nominalDeposit: data.nominalDeposit ?? null,
        fotoUtama,
        keterangan: data.keterangan || null,
      },
      include: { kategori: true },
    });

    await recordAuditLog({
      userId: admin.id,
      entityType: "Kendaraan",
      entityId: vehicle.id,
      action: "CREATE_VEHICLE",
      oldStatus: null,
      newStatus: vehicle.statusKendaraan,
      note: `Tambah unit ${vehicle.merk} ${vehicle.tipe} (${vehicle.nomorPolisi}).`,
    });

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
