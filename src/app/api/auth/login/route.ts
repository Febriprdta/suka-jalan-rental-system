import { NextResponse } from "next/server";
import { UserStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  checkLoginRateLimit,
  createSession,
  resetLoginRateLimit,
  verifyPassword,
} from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { HttpError } from "@/lib/rbac";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = loginSchema.parse(body);

    checkLoginRateLimit(data.email);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: {
        role: true,
        customer: { select: { id: true } },
      },
    });

    if (!user || user.statusUser !== UserStatus.AKTIF) {
      throw new HttpError(401, "Email atau kata sandi salah.");
    }

    const ok = await verifyPassword(data.password, user.passwordHash);
    if (!ok) {
      throw new HttpError(401, "Email atau kata sandi salah.");
    }

    resetLoginRateLimit(data.email);
    await createSession(user.id);

    return NextResponse.json({
      message: "Login berhasil.",
      user: {
        id: user.id,
        email: user.email,
        namaUser: user.namaUser,
        role: user.role.namaRole,
        customerId: user.customer?.id ?? null,
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
