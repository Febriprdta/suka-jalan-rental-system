import { RoleName } from "@prisma/client";
import type { AuthUser } from "./auth";

export class HttpError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isAdmin(user: AuthUser | null | undefined): boolean {
  return user?.role === RoleName.ADMIN_OWNER;
}

export function assertAuthenticated(
  user: AuthUser | null | undefined
): asserts user is AuthUser {
  if (!user) {
    throw new HttpError(401, "Silakan login terlebih dahulu.", "UNAUTHORIZED");
  }
}

export function assertAdmin(
  user: AuthUser | null | undefined
): asserts user is AuthUser {
  assertAuthenticated(user);
  if (!isAdmin(user)) {
    throw new HttpError(
      403,
      "Akses ditolak. Halaman atau aksi ini hanya untuk Admin/Owner.",
      "FORBIDDEN"
    );
  }
}

export function assertCanAccessCustomer(
  user: AuthUser | null | undefined,
  targetCustomerId: string
): void {
  assertAuthenticated(user);
  if (isAdmin(user)) return;
  if (!user.customerId || user.customerId !== targetCustomerId) {
    throw new HttpError(
      403,
      "Akses ditolak. Anda hanya dapat mengakses data milik Anda sendiri.",
      "FORBIDDEN"
    );
  }
}
