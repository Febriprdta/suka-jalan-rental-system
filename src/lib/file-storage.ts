import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  validateSignatureDataUrl,
  validateUploadedBuffer,
} from "./file-validation";

export type PrivateSubdir = "documents" | "payments" | "inspections" | "signatures";

export function getPrivateStorageRoot(): string {
  const configured = process.env.PRIVATE_STORAGE_DIR || "./storage/private";
  return path.resolve(process.cwd(), configured);
}

function assertSafeRelativePath(relPath: string): string {
  const root = getPrivateStorageRoot();
  const full = path.resolve(root, relPath);
  if (!full.startsWith(root + path.sep)) {
    throw new Error("Akses path berkas tidak diizinkan.");
  }
  return full;
}

export async function savePrivateFile(
  buffer: Buffer,
  subdir: PrivateSubdir,
  options?: { allowPdf?: boolean; originalName?: string }
): Promise<{ relativePath: string; mimeType: string; size: number }> {
  const check = validateUploadedBuffer(buffer, {
    allowPdf: options?.allowPdf ?? true,
    originalName: options?.originalName,
  });

  if (!check.valid || !check.mimeType || !check.extension) {
    throw new Error(check.error ?? "Berkas unggahan tidak valid.");
  }

  const dir = path.join(getPrivateStorageRoot(), subdir);
  await fs.mkdir(dir, { recursive: true });

  const fileName = `${crypto.randomUUID()}.${check.extension}`;
  const relativePath = `${subdir}/${fileName}`;
  const fullPath = assertSafeRelativePath(relativePath);

  await fs.writeFile(fullPath, buffer);

  return {
    relativePath,
    mimeType: check.mimeType,
    size: buffer.length,
  };
}

export async function savePrivateSignature(
  dataUrl: string
): Promise<{ relativePath: string; mimeType: "image/png"; size: number }> {
  const check = validateSignatureDataUrl(dataUrl);
  if (!check.valid || !check.buffer) {
    throw new Error(check.error ?? "Tanda tangan tidak valid.");
  }

  const dir = path.join(getPrivateStorageRoot(), "signatures");
  await fs.mkdir(dir, { recursive: true });

  const fileName = `${crypto.randomUUID()}.png`;
  const relativePath = `signatures/${fileName}`;
  const fullPath = assertSafeRelativePath(relativePath);

  await fs.writeFile(fullPath, check.buffer);

  return {
    relativePath,
    mimeType: "image/png",
    size: check.buffer.length,
  };
}

export async function readPrivateFile(relativePath: string): Promise<Buffer> {
  const fullPath = assertSafeRelativePath(relativePath);
  return fs.readFile(fullPath);
}

export async function deletePrivateFileIfExists(
  relativePath: string | null | undefined
): Promise<void> {
  if (!relativePath) return;
  try {
    const fullPath = assertSafeRelativePath(relativePath);
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing files during cleanup
  }
}
