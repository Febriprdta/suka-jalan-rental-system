import { MAX_SIGNATURE_BYTES, MAX_UPLOAD_BYTES } from "./constants";

export type AllowedMimeType = "image/jpeg" | "image/png" | "application/pdf";

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  mimeType?: AllowedMimeType;
  extension?: "jpg" | "png" | "pdf";
}

function detectMagicMime(buffer: Buffer): {
  mimeType: AllowedMimeType;
  extension: "jpg" | "png" | "pdf";
} | null {
  if (buffer.length < 4) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png", extension: "png" };
  }

  // PDF: %PDF (25 50 44 46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mimeType: "application/pdf", extension: "pdf" };
  }

  return null;
}

export function validateUploadedBuffer(
  buffer: Buffer,
  options?: {
    allowPdf?: boolean;
    maxBytes?: number;
    originalName?: string;
  }
): FileValidationResult {
  const allowPdf = options?.allowPdf ?? true;
  const maxBytes = options?.maxBytes ?? MAX_UPLOAD_BYTES;

  if (!buffer || buffer.length === 0) {
    return {
      valid: false,
      error: "Berkas kosong atau rusak tidak dapat diunggah.",
    };
  }

  if (buffer.length > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `Ukuran berkas melebihi batas maksimal ${maxMb} MB.`,
    };
  }

  const detected = detectMagicMime(buffer);
  if (!detected) {
    return {
      valid: false,
      error:
        "Format berkas tidak didukung atau berkas rusak. Gunakan JPG, PNG, atau PDF yang valid.",
    };
  }

  if (!allowPdf && detected.mimeType === "application/pdf") {
    return {
      valid: false,
      error: "Unggahan foto hanya mendukung format gambar JPG atau PNG.",
    };
  }

  return {
    valid: true,
    mimeType: detected.mimeType,
    extension: detected.extension,
  };
}

export function validateSignatureDataUrl(dataUrl: string): {
  valid: boolean;
  buffer?: Buffer;
  error?: string;
} {
  if (!dataUrl || typeof dataUrl !== "string") {
    return { valid: false, error: "Tanda tangan elektronik wajib diisi." };
  }

  const match = dataUrl.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      valid: false,
      error: "Format tanda tangan elektronik tidak valid (harus PNG).",
    };
  }

  const buffer = Buffer.from(match[1], "base64");
  const check = validateUploadedBuffer(buffer, {
    allowPdf: false,
    maxBytes: MAX_SIGNATURE_BYTES,
  });

  if (!check.valid || check.mimeType !== "image/png") {
    return {
      valid: false,
      error: check.error ?? "Berkas tanda tangan tidak valid.",
    };
  }

  return { valid: true, buffer };
}
