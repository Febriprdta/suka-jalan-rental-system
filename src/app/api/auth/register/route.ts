import { NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { generateCode } from "@/lib/format";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

const registerSchema = z.object({
  namaLengkap: z.string().trim().min(3, "Nama lengkap minimal 3 karakter."),
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  nomorHp: z
    .string()
    .trim()
    .min(10, "Nomor HP/WhatsApp wajib diisi minimal 10 digit."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter untuk keamanan akun."),
  persetujuanData: z.boolean().refine((v) => v === true, {
    message: "Anda wajib menyetujui pemberitahuan pemrosesan data pribadi.",
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new HttpError(409, "Email sudah terdaftar. Silakan login.");
    }

    const rolePenyewa = await prisma.role.findUnique({
      where: { namaRole: RoleName.PENYEWA },
    });
    if (!rolePenyewa) {
      throw new HttpError(
        500,
        "Konfigurasi peran sistem belum siap. Jalankan seed database."
      );
    }

    const passwordHash = await hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          roleId: rolePenyewa.id,
          namaUser: data.namaLengkap,
          email: data.email,
          passwordHash,
          nomorHp: data.nomorHp,
        },
      });

      const customer = await tx.customer.create({
        data: {
          userId: user.id,
          kodeCustomer: generateCode("SJI-CUST"),
          namaLengkap: data.namaLengkap,
          nomorHp: data.nomorHp,
          persetujuanDataAt: new Date(),
        },
      });

      await recordAuditLog(
        {
          userId: user.id,
          entityType: "Customer",
          entityId: customer.id,
          action: "REGISTER_ACCOUNT",
          oldStatus: null,
          newStatus: customer.statusVerifikasi,
          note: "Registrasi akun penyewa baru dengan persetujuan PDP.",
        },
        tx
      );

      return { user, customer };
    });

    await createSession(created.user.id);

    return NextResponse.json(
      {
        message: "Registrasi berhasil.",
        user: {
          id: created.user.id,
          email: created.user.email,
          namaUser: created.user.namaUser,
          role: RoleName.PENYEWA,
          customerId: created.customer.id,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err);
  }
}
