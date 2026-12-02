import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readPrivateFile } from "@/lib/file-storage";
import { assertCanAccessCustomer, HttpError } from "@/lib/rbac";
import { apiError } from "@/lib/api-response";

/**
 * Authorized Private File Streaming Endpoint (UAT-SEC-01 & KNF-02)
 * Categories:
 *  - document  -> dokumen_penyewa.id
 *  - payment   -> pembayaran.id
 *  - inspection -> dokumentasi_kendaraan.id
 *  - signature -> "handover-renter:<rentalId>" | "handover-officer:<rentalId>" | "return-renter:<rentalId>" | "return-officer:<rentalId>"
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ category: string; id: string }> }
) {
  try {
    const user = await requireAuth();
    const { category, id } = await context.params;

    let filePath: string | null = null;
    let mimeType = "application/octet-stream";

    if (category === "document") {
      const doc = await prisma.dokumenPenyewa.findUnique({
        where: { id },
      });
      if (!doc) throw new HttpError(404, "Dokumen tidak ditemukan.");
      assertCanAccessCustomer(user, doc.customerId);
      filePath = doc.filePath;
      mimeType = doc.mimeType;
    } else if (category === "payment") {
      const pay = await prisma.pembayaran.findUnique({
        where: { id },
        include: { booking: { select: { customerId: true } } },
      });
      if (!pay || !pay.buktiPembayaranPath) {
        throw new HttpError(404, "Bukti pembayaran tidak ditemukan.");
      }
      assertCanAccessCustomer(user, pay.booking.customerId);
      filePath = pay.buktiPembayaranPath;
      mimeType = pay.buktiMimeType ?? "image/png";
    } else if (category === "inspection") {
      const photo = await prisma.dokumentasiKendaraan.findUnique({
        where: { id },
        include: {
          rental: { include: { booking: { select: { customerId: true } } } },
        },
      });
      if (!photo) throw new HttpError(404, "Foto pemeriksaan tidak ditemukan.");
      assertCanAccessCustomer(user, photo.rental.booking.customerId);
      filePath = photo.filePath;
      mimeType = photo.mimeType;
    } else if (category === "signature") {
      const [kind, rentalId] = id.split("__");
      if (!kind || !rentalId) {
        throw new HttpError(400, "Parameter tanda tangan tidak valid.");
      }
      const rental = await prisma.rental.findUnique({
        where: { id: rentalId },
        include: {
          booking: { select: { customerId: true } },
          serahTerima: true,
          pengembalian: true,
        },
      });
      if (!rental) throw new HttpError(404, "Transaksi rental tidak ditemukan.");
      assertCanAccessCustomer(user, rental.booking.customerId);

      if (kind === "handover-renter") {
        filePath = rental.serahTerima?.tandaTanganPenyewaPath ?? null;
      } else if (kind === "handover-officer") {
        filePath = rental.serahTerima?.tandaTanganPetugasPath ?? null;
      } else if (kind === "return-renter") {
        filePath = rental.pengembalian?.tandaTanganPenyewaPath ?? null;
      } else if (kind === "return-officer") {
        filePath = rental.pengembalian?.tandaTanganPetugasPath ?? null;
      }
      mimeType = "image/png";
    } else {
      throw new HttpError(404, "Kategori berkas tidak dikenali.");
    }

    if (!filePath) {
      throw new HttpError(404, "Berkas tidak ditemukan.");
    }

    const buffer = await readPrivateFile(filePath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
