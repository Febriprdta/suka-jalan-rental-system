import {
  JenisDokumen,
  StatusDokumen,
  StatusVerifikasi,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { recordAuditLog } from "../audit";
import { savePrivateFile } from "../file-storage";
import { HttpError } from "../rbac";

export const updateProfileSchema = z.object({
  namaLengkap: z.string().trim().min(3, "Nama lengkap minimal 3 karakter."),
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK wajib terdiri dari 16 digit angka."),
  nomorSim: z.string().trim().min(5, "Nomor SIM wajib diisi minimal 5 karakter."),
  masaBerlakuSim: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Tanggal masa berlaku SIM tidak valid.",
  }),
  nomorHp: z
    .string()
    .trim()
    .min(10, "Nomor HP/WhatsApp wajib diisi minimal 10 digit."),
  alamat: z.string().trim().min(10, "Alamat lengkap wajib diisi minimal 10 karakter."),
  persetujuanData: z.boolean().refine((v) => v === true, {
    message:
      "Anda harus menyetujui pernyataan pemberitahuan dan pemrosesan data pribadi.",
  }),
});

export const verifyDecisionSchema = z
  .object({
    hasilVerifikasi: z.nativeEnum(StatusVerifikasi),
    catatanAdmin: z.string().trim().optional().default(""),
    dokumenUpdates: z
      .array(
        z.object({
          dokumenId: z.string().min(1),
          statusVerifikasi: z.nativeEnum(StatusDokumen),
          catatanAdmin: z.string().trim().optional(),
        })
      )
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      if (
        (data.hasilVerifikasi === StatusVerifikasi.PERLU_PERBAIKAN ||
          data.hasilVerifikasi === StatusVerifikasi.DITOLAK) &&
        data.catatanAdmin.trim().length < 3
      ) {
        return false;
      }
      return true;
    },
    {
      message:
        "Catatan/alasan wajib diisi saat menetapkan status Perlu Perbaikan atau Ditolak.",
      path: ["catatanAdmin"],
    }
  );

export async function updateCustomerProfile(
  userId: string,
  customerId: string,
  payload: z.infer<typeof updateProfileSchema>
) {
  const data = updateProfileSchema.parse(payload);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.customer.findUnique({
      where: { id: customerId },
    });
    if (!existing) {
      throw new HttpError(404, "Profil penyewa tidak ditemukan.");
    }

    const customer = await tx.customer.update({
      where: { id: customerId },
      data: {
        namaLengkap: data.namaLengkap,
        nik: data.nik,
        nomorSim: data.nomorSim,
        masaBerlakuSim: new Date(data.masaBerlakuSim),
        nomorHp: data.nomorHp,
        alamat: data.alamat,
        persetujuanDataAt: existing.persetujuanDataAt ?? new Date(),
      },
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        namaUser: data.namaLengkap,
        nomorHp: data.nomorHp,
      },
    });

    await recordAuditLog(
      {
        userId,
        entityType: "Customer",
        entityId: customerId,
        action: "UPDATE_PROFILE",
        oldStatus: existing.statusVerifikasi,
        newStatus: customer.statusVerifikasi,
        note: "Penyewa memperbarui profil identitas & persetujuan PDP.",
      },
      tx
    );

    return customer;
  });

  return updated;
}

export async function uploadCustomerDocument(params: {
  userId: string;
  customerId: string;
  jenisDokumen: JenisDokumen;
  nomorDokumen?: string | null;
  buffer: Buffer;
  originalName: string;
}) {
  const saved = await savePrivateFile(params.buffer, "documents", {
    allowPdf: true,
    originalName: params.originalName,
  });

  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({
      where: { id: params.customerId },
    });
    if (!customer) {
      throw new HttpError(404, "Profil penyewa tidak ditemukan.");
    }

    // Jika dokumen jenis sama sudah ada (re-upload untuk UAT-VER-03), perbarui rekamannya
    const existingDoc = await tx.dokumenPenyewa.findFirst({
      where: {
        customerId: params.customerId,
        jenisDokumen: params.jenisDokumen,
      },
      orderBy: { tanggalUpload: "desc" },
    });

    const doc = existingDoc
      ? await tx.dokumenPenyewa.update({
          where: { id: existingDoc.id },
          data: {
            nomorDokumen: params.nomorDokumen ?? existingDoc.nomorDokumen,
            filePath: saved.relativePath,
            originalName: params.originalName,
            mimeType: saved.mimeType,
            fileSize: saved.size,
            statusVerifikasi: StatusDokumen.MENUNGGU,
            catatanAdmin: null,
            tanggalUpload: new Date(),
          },
        })
      : await tx.dokumenPenyewa.create({
          data: {
            customerId: params.customerId,
            jenisDokumen: params.jenisDokumen,
            nomorDokumen: params.nomorDokumen ?? null,
            filePath: saved.relativePath,
            originalName: params.originalName,
            mimeType: saved.mimeType,
            fileSize: saved.size,
            statusVerifikasi: StatusDokumen.MENUNGGU,
          },
        });

    // UAT-VER-03: Jika sebelumnya PERLU_PERBAIKAN atau DITOLAK, unggah ulang mengembalikan ke MENUNGGU
    const oldStatus = customer.statusVerifikasi;
    let newStatus = oldStatus;
    if (
      oldStatus === StatusVerifikasi.PERLU_PERBAIKAN ||
      oldStatus === StatusVerifikasi.DITOLAK
    ) {
      newStatus = StatusVerifikasi.MENUNGGU;
      await tx.customer.update({
        where: { id: params.customerId },
        data: {
          statusVerifikasi: StatusVerifikasi.MENUNGGU,
        },
      });
    }

    await recordAuditLog(
      {
        userId: params.userId,
        entityType: "DokumenPenyewa",
        entityId: doc.id,
        action: existingDoc ? "REUPLOAD_DOCUMENT" : "UPLOAD_DOCUMENT",
        oldStatus,
        newStatus,
        note: `Unggah dokumen ${params.jenisDokumen} oleh penyewa.`,
      },
      tx
    );

    return { dokumen: doc, statusVerifikasi: newStatus };
  });
}

export async function decideCustomerVerification(params: {
  adminUserId: string;
  customerId: string;
  payload: z.infer<typeof verifyDecisionSchema>;
}) {
  const data = verifyDecisionSchema.parse(params.payload);

  return prisma.$transaction(async (tx) => {
    const customer = await tx.customer.findUnique({
      where: { id: params.customerId },
      include: { dokumen: true },
    });

    if (!customer) {
      throw new HttpError(404, "Data penyewa tidak ditemukan.");
    }

    if (data.hasilVerifikasi === StatusVerifikasi.DISETUJUI) {
      const hasKtp = customer.dokumen.some(
        (d) => d.jenisDokumen === JenisDokumen.KTP
      );
      const hasSim = customer.dokumen.some(
        (d) => d.jenisDokumen === JenisDokumen.SIM
      );
      if (!hasKtp || !hasSim) {
        throw new HttpError(
          422,
          "Penyewa belum melengkapi dokumen wajib KTP dan SIM untuk dapat disetujui."
        );
      }
    }

    // Update status dokumen individual bila disertakan
    for (const upd of data.dokumenUpdates) {
      await tx.dokumenPenyewa.updateMany({
        where: { id: upd.dokumenId, customerId: params.customerId },
        data: {
          statusVerifikasi: upd.statusVerifikasi,
          catatanAdmin: upd.catatanAdmin ?? null,
        },
      });
    }

    // Jika hasil keseluruhan DISETUJUI dan tidak ada update dokumen spesifik, tandai KTP/SIM terverifikasi
    if (
      data.hasilVerifikasi === StatusVerifikasi.DISETUJUI &&
      data.dokumenUpdates.length === 0
    ) {
      await tx.dokumenPenyewa.updateMany({
        where: { customerId: params.customerId },
        data: { statusVerifikasi: StatusDokumen.TERVERIFIKASI },
      });
    }

    const oldStatus = customer.statusVerifikasi;

    const updatedCustomer = await tx.customer.update({
      where: { id: params.customerId },
      data: {
        statusVerifikasi: data.hasilVerifikasi,
        catatanVerifikasi: data.catatanAdmin || null,
      },
    });

    const verifRecord = await tx.verifikasiPenyewa.create({
      data: {
        customerId: params.customerId,
        verifiedById: params.adminUserId,
        hasilVerifikasi: data.hasilVerifikasi,
        catatanAdmin: data.catatanAdmin || null,
      },
    });

    await recordAuditLog(
      {
        userId: params.adminUserId,
        entityType: "Customer",
        entityId: params.customerId,
        action: "VERIFY_CUSTOMER",
        oldStatus,
        newStatus: data.hasilVerifikasi,
        note: data.catatanAdmin || `Status verifikasi diubah ke ${data.hasilVerifikasi}.`,
      },
      tx
    );

    return { customer: updatedCustomer, verifikasi: verifRecord };
  });
}
