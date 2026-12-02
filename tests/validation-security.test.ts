import { describe, expect, it } from "vitest";
import { RoleName } from "@prisma/client";
import {
  validateSignatureDataUrl,
  validateUploadedBuffer,
} from "@/lib/file-validation";
import { redactSensitiveText } from "@/lib/audit";
import {
  assertAdmin,
  assertCanAccessCustomer,
  HttpError,
} from "@/lib/rbac";
import { updateProfileSchema } from "@/lib/services/verification";
import type { AuthUser } from "@/lib/auth";

const VALID_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082",
  "hex"
);
const VALID_JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const VALID_PDF = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "utf8");

describe("Validasi Input, Berkas & Keamanan Akses (U-01, U-02, U-09, UAT-VAL-01, UAT-SEC-01)", () => {
  it("U-01: menolak profil dengan data wajib kosong atau NIK tidak valid", () => {
    const parsed = updateProfileSchema.safeParse({
      namaLengkap: "",
      nik: "123",
      nomorSim: "",
      masaBerlakuSim: "not-a-date",
      nomorHp: "081",
      alamat: "",
      persetujuanData: false,
    });
    expect(parsed.success).toBe(false);
  });

  it("U-02 / UAT-VAL-01: menerima berkas JPG, PNG, dan PDF valid berdasarkan magic bytes", () => {
    expect(validateUploadedBuffer(VALID_PNG).valid).toBe(true);
    expect(validateUploadedBuffer(VALID_JPG).valid).toBe(true);
    expect(validateUploadedBuffer(VALID_PDF, { allowPdf: true }).valid).toBe(true);
  });

  it("U-02 / UAT-VAL-01: menolak berkas kosong, tipe tidak didukung/spoofing, PDF saat foto, dan ukuran > 5 MB", () => {
    expect(validateUploadedBuffer(Buffer.alloc(0)).valid).toBe(false);
    expect(
      validateUploadedBuffer(Buffer.from("<html>malicious</html>")).valid
    ).toBe(false);
    expect(validateUploadedBuffer(VALID_PDF, { allowPdf: false }).valid).toBe(
      false
    );
    const oversized = Buffer.concat([VALID_PNG, Buffer.alloc(6 * 1024 * 1024)]);
    expect(validateUploadedBuffer(oversized).valid).toBe(false);
  });

  it("E-Signature: memvalidasi data URL PNG tanda tangan elektronik", () => {
    const validSig = `data:image/png;base64,${VALID_PNG.toString("base64")}`;
    expect(validateSignatureDataUrl(validSig).valid).toBe(true);
    expect(validateSignatureDataUrl("").valid).toBe(false);
    expect(validateSignatureDataUrl("data:image/jpeg;base64,AAAA").valid).toBe(
      false
    );
  });

  it("Bab 3.4(5): menyamarkan NIK dan path berkas privat pada audit log", () => {
    const raw =
      "Verifikasi NIK 6472010101990001 berkas /storage/private/documents/ktp.png";
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain("6472010101990001");
    expect(redacted).not.toContain("/storage/private/documents/ktp.png");
    expect(redacted).toContain("[ID-REDACTED]");
    expect(redacted).toContain("[PATH-REDACTED]");
  });

  it("U-09 / UAT-SEC-01: memblokir penyewa mengakses halaman Admin atau data penyewa lain", () => {
    const renter1: AuthUser = {
      id: "u1",
      email: "r1@test.local",
      namaUser: "Penyewa 1",
      nomorHp: "08120001",
      role: RoleName.PENYEWA,
      customerId: "cust-1",
    };
    const admin: AuthUser = {
      id: "a1",
      email: "admin@test.local",
      namaUser: "Admin",
      nomorHp: "08120000",
      role: RoleName.ADMIN_OWNER,
      customerId: null,
    };

    expect(() => assertAdmin(null)).toThrowError(HttpError);
    expect(() => assertAdmin(renter1)).toThrowError(/Akses ditolak/);
    expect(() => assertAdmin(admin)).not.toThrow();

    // Penyewa 1 boleh lihat data miliknya sendiri, ditolak saat lihat cust-2
    expect(() => assertCanAccessCustomer(renter1, "cust-1")).not.toThrow();
    expect(() => assertCanAccessCustomer(renter1, "cust-2")).toThrowError(
      /Akses ditolak/
    );
    expect(() => assertCanAccessCustomer(admin, "cust-2")).not.toThrow();
  });
});
