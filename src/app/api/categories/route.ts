import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";

const categorySchema = z.object({
  namaKategori: z.string().trim().min(2, "Nama kategori minimal 2 karakter."),
  deskripsi: z.string().trim().optional(),
  defaultDeposit: z.coerce.number().int().min(0).default(2500000),
});

export async function GET() {
  try {
    const categories = await prisma.kategoriKendaraan.findMany({
      orderBy: { namaKategori: "asc" },
      include: { _count: { select: { kendaraan: true } } },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const data = categorySchema.parse(body);
    const category = await prisma.kategoriKendaraan.create({ data });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
