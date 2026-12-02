import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { RoleName, UserStatus } from "@prisma/client";
import { prisma } from "./db";
import { HttpError } from "./rbac";

export const SESSION_COOKIE_NAME = "sji_session";
const SESSION_HOURS = Number(process.env.SESSION_MAX_AGE_HOURS ?? "24");

export interface AuthUser {
  id: string;
  email: string;
  namaUser: string;
  nomorHp: string;
  role: RoleName;
  customerId: string | null;
}

// Simple in-memory login rate limiter (per email/IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return;
  }
  entry.count += 1;
  if (entry.count > 15) {
    throw new HttpError(
      429,
      "Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.",
      "RATE_LIMITED"
    );
  }
}

export function resetLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    await prisma.session
      .deleteMany({ where: { tokenHash } })
      .catch(() => undefined);
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getUserBySessionToken(
  rawToken: string | undefined
): Promise<AuthUser | null> {
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          role: true,
          customer: { select: { id: true } },
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }

  if (session.user.statusUser !== UserStatus.AKTIF) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    namaUser: session.user.namaUser,
    nomorHp: session.user.nomorHp,
    role: session.user.role.namaRole,
    customerId: session.user.customer?.id ?? null,
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getUserBySessionToken(rawToken);
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new HttpError(401, "Silakan login terlebih dahulu.", "UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== RoleName.ADMIN_OWNER) {
    throw new HttpError(
      403,
      "Akses ditolak. Hanya Admin/Owner yang berwenang.",
      "FORBIDDEN"
    );
  }
  return user;
}
