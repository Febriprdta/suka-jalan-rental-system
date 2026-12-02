import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { validateUploadedBuffer } from "./file-validation";

const PUBLIC_VEHICLES_DIR = path.resolve(
  process.cwd(),
  "public",
  "uploads",
  "vehicles"
);

/**
 * Menyimpan foto unit kendaraan untuk tampilan storepage publik
 * dengan validasi magic bytes JPG/PNG dan batas ukuran 5 MB.
 */
export async function savePublicVehiclePhoto(
  buffer: Buffer,
  originalName?: string
): Promise<{ publicUrl: string; mimeType: string; size: number }> {
  const check = validateUploadedBuffer(buffer, {
    allowPdf: false,
    originalName,
  });

  if (!check.valid || !check.mimeType || !check.extension) {
    throw new Error(
      check.error ?? "Foto kendaraan harus berformat JPG atau PNG yang valid."
    );
  }

  await fs.mkdir(PUBLIC_VEHICLES_DIR, { recursive: true });
  const fileName = `unit-${crypto.randomUUID()}.${check.extension}`;
  const fullPath = path.join(PUBLIC_VEHICLES_DIR, fileName);

  await fs.writeFile(fullPath, buffer);

  return {
    publicUrl: `/uploads/vehicles/${fileName}`,
    mimeType: check.mimeType,
    size: buffer.length,
  };
}

const PUBLIC_PAYMENT_DIR = path.resolve(
  process.cwd(),
  "public",
  "uploads",
  "payment"
);

/**
 * Menyimpan gambar QRIS pembayaran yang diunggah Admin untuk laman checkout.
 */
export async function savePublicQrisPhoto(
  buffer: Buffer,
  originalName?: string
): Promise<{ publicUrl: string; mimeType: string; size: number }> {
  const check = validateUploadedBuffer(buffer, {
    allowPdf: false,
    originalName,
  });

  if (!check.valid || !check.mimeType || !check.extension) {
    throw new Error(
      check.error ?? "Gambar QRIS harus berformat JPG atau PNG yang valid."
    );
  }

  await fs.mkdir(PUBLIC_PAYMENT_DIR, { recursive: true });
  const fileName = `qris-${crypto.randomUUID()}.${check.extension}`;
  const fullPath = path.join(PUBLIC_PAYMENT_DIR, fileName);

  await fs.writeFile(fullPath, buffer);

  return {
    publicUrl: `/uploads/payment/${fileName}`,
    mimeType: check.mimeType,
    size: buffer.length,
  };
}
