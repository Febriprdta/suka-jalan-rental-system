import fs from "node:fs/promises";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BahanBakar,
  JenisDokumen,
  JenisFotoInspeksi,
  JenisPembayaran,
  MetodePembayaran,
  RoleName,
  StatusBooking,
  StatusDeposit,
  StatusKendaraan,
  StatusKondisiItem,
  StatusPembayaran,
  StatusRental,
  StatusVerifikasi,
  Transmisi,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  decideCustomerVerification,
  updateCustomerProfile,
  uploadCustomerDocument,
} from "@/lib/services/verification";
import { createBooking } from "@/lib/services/booking";
import { submitPayment, verifyPayment } from "@/lib/services/payment";
import {
  assertInitialInspectionImmutable,
  createInitialHandover,
} from "@/lib/services/handover";
import {
  createReturnInspection,
  getInspectionComparison,
} from "@/lib/services/return";
import { searchTransactionHistory } from "@/lib/services/report";

const VALID_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082",
  "hex"
);
const VALID_SIGNATURE = `data:image/png;base64,${VALID_PNG.toString("base64")}`;

describe("Alur End-to-End Bisnis & UAT (U-03 s.d. U-10, 15 Skenario UAT)", () => {
  let adminUserId: string;
  let renterUserId: string;
  let customerId: string;
  let vehicleId: string;
  let bookingId: string;
  let rentalId: string;

  beforeAll(async () => {
    // Pastikan storage tes terpisah dari dev/uat
    process.env.PRIVATE_STORAGE_DIR = "./storage/test-private";

    // Bersihkan tabel pada DB test secara berurutan
    await prisma.auditLog.deleteMany();
    await prisma.dokumentasiKendaraan.deleteMany();
    await prisma.kondisiKendaraan.deleteMany();
    await prisma.pengembalian.deleteMany();
    await prisma.serahTerima.deleteMany();
    await prisma.pembayaran.deleteMany();
    await prisma.rental.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.maintenance.deleteMany();
    await prisma.kendaraan.deleteMany();
    await prisma.kategoriKendaraan.deleteMany();
    await prisma.verifikasiPenyewa.deleteMany();
    await prisma.dokumenPenyewa.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();

    const roleAdmin = await prisma.role.create({
      data: {
        namaRole: RoleName.ADMIN_OWNER,
        deskripsi: "Admin Test",
        hakAkses: { all: true },
      },
    });
    const rolePenyewa = await prisma.role.create({
      data: {
        namaRole: RoleName.PENYEWA,
        deskripsi: "Penyewa Test",
        hakAkses: { own: true },
      },
    });

    const admin = await prisma.user.create({
      data: {
        roleId: roleAdmin.id,
        namaUser: "Admin Uji",
        email: "admin@test.local",
        passwordHash: "hash",
        nomorHp: "081200000000",
      },
    });
    adminUserId = admin.id;

    const renter = await prisma.user.create({
      data: {
        roleId: rolePenyewa.id,
        namaUser: "Penyewa Uji",
        email: "renter@test.local",
        passwordHash: "hash",
        nomorHp: "081211111111",
      },
    });
    renterUserId = renter.id;

    const customer = await prisma.customer.create({
      data: {
        userId: renter.id,
        kodeCustomer: "TEST-CUST-01",
        namaLengkap: "Penyewa Uji",
        nomorHp: "081211111111",
      },
    });
    customerId = customer.id;

    const kategori = await prisma.kategoriKendaraan.create({
      data: { namaKategori: "MPV Test", defaultDeposit: 2500000 },
    });

    const vehicle = await prisma.kendaraan.create({
      data: {
        kategoriId: kategori.id,
        merk: "Toyota",
        tipe: "Avanza Test",
        tahun: 2024,
        nomorPolisi: "KT 8888 TST",
        warna: "Putih",
        jumlahKursi: 7,
        transmisi: Transmisi.OTOMATIS,
        bahanBakar: BahanBakar.BENSIN,
        hargaHarian: 500000,
        nominalDeposit: 2500000,
        statusKendaraan: StatusKendaraan.TERSEDIA,
      },
    });
    vehicleId = vehicle.id;
  });

  afterAll(async () => {
    await fs
      .rm(path.resolve(process.cwd(), "./storage/test-private"), {
        recursive: true,
        force: true,
      })
      .catch(() => undefined);
    await prisma.$disconnect();
  });

  it("UAT-VER-01, UAT-VER-02 (U-03) & UAT-VER-03: unggah dokumen, perlu perbaikan, unggah ulang -> menunggu -> disetujui", async () => {
    await updateCustomerProfile(renterUserId, customerId, {
      namaLengkap: "Penyewa Uji Lengkap",
      nik: "6472010101990009",
      nomorSim: "SIM-A-998877",
      masaBerlakuSim: "2029-12-31",
      nomorHp: "081211111111",
      alamat: "Jl. Test Samarinda No. 99, Kalimantan Timur",
      persetujuanData: true,
    });

    await uploadCustomerDocument({
      userId: renterUserId,
      customerId,
      jenisDokumen: JenisDokumen.KTP,
      buffer: VALID_PNG,
      originalName: "ktp.png",
    });

    await uploadCustomerDocument({
      userId: renterUserId,
      customerId,
      jenisDokumen: JenisDokumen.SIM,
      buffer: VALID_PNG,
      originalName: "sim-blur.png",
    });

    // Admin set PERLU_PERBAIKAN dengan catatan (U-03 / UAT-VER-02)
    const rev = await decideCustomerVerification({
      adminUserId,
      customerId,
      payload: {
        hasilVerifikasi: StatusVerifikasi.PERLU_PERBAIKAN,
        catatanAdmin: "Foto SIM kurang terbaca, mohon unggah ulang.",
        dokumenUpdates: [],
      },
    });
    expect(rev.customer.statusVerifikasi).toBe(StatusVerifikasi.PERLU_PERBAIKAN);
    expect(rev.verifikasi.verifiedById).toBe(adminUserId);

    // UAT-VER-03: Penyewa unggah ulang SIM -> status otomatis kembali MENUNGGU
    const reupload = await uploadCustomerDocument({
      userId: renterUserId,
      customerId,
      jenisDokumen: JenisDokumen.SIM,
      buffer: VALID_PNG,
      originalName: "sim-jelas.png",
    });
    expect(reupload.statusVerifikasi).toBe(StatusVerifikasi.MENUNGGU);
  });

  it("UAT-BOOK-01 & UAT-BOOK-02 (U-05): tolak durasi < 24 jam, buat booking valid, tolak jadwal bertabrakan", async () => {
    const start = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const shortEnd = new Date(start.getTime() + 12 * 60 * 60 * 1000);
    const validEnd = new Date(start.getTime() + 48 * 60 * 60 * 1000);

    // Durasi < 24 jam ditolak (AB-01)
    await expect(
      createBooking({
        userId: renterUserId,
        customerId,
        payload: {
          kendaraanId: vehicleId,
          tanggalMulai: start.toISOString(),
          tanggalSelesai: shortEnd.toISOString(),
        },
      })
    ).rejects.toThrow(/24 jam/);

    // Booking valid 2 hari (Rp1.000.000, DP 30% = Rp300.000)
    const booking = await createBooking({
      userId: renterUserId,
      customerId,
      payload: {
        kendaraanId: vehicleId,
        tanggalMulai: start.toISOString(),
        tanggalSelesai: validEnd.toISOString(),
      },
    });
    bookingId = booking.id;
    expect(booking.durasiHari).toBe(2);
    expect(booking.totalKesepakatan).toBe(1000000);
    expect(booking.nominalDpWajib).toBe(300000);

    // Booking bertabrakan ditolak (U-05 / UAT-BOOK-02)
    const overlapStart = new Date(start.getTime() + 12 * 60 * 60 * 1000);
    const overlapEnd = new Date(validEnd.getTime() + 12 * 60 * 60 * 1000);
    await expect(
      createBooking({
        userId: renterUserId,
        customerId,
        payload: {
          kendaraanId: vehicleId,
          tanggalMulai: overlapStart.toISOString(),
          tanggalSelesai: overlapEnd.toISOString(),
        },
      })
    ).rejects.toThrow(/bertabrakan/i);
  });

  it("UAT-PAY-01, UAT-PAY-02, U-04 & UAT-PAY-03 (U-06): tolak bukti tidak valid, verifikasi DP 30%, blokir serah terima sebelum verifikasi & lunas", async () => {
    // Bukti tidak sesuai ditolak (UAT-PAY-02)
    const badPay = await submitPayment({
      userId: renterUserId,
      payload: {
        bookingId,
        jenisPembayaran: JenisPembayaran.DP,
        metodePembayaran: MetodePembayaran.TRANSFER_BANK,
        jumlahBayar: 300000,
      },
      proofBuffer: VALID_PNG,
      proofOriginalName: "bukti-buram.png",
    });

    const rejected = await verifyPayment({
      adminUserId,
      paymentId: badPay.id,
      payload: {
        statusPembayaran: StatusPembayaran.DITOLAK,
        alasanPenolakan: "Nominal tidak terbaca pada struk transfer.",
      },
    });
    expect(rejected.payment.statusPembayaran).toBe(StatusPembayaran.DITOLAK);
    expect(rejected.summary.isDpFulfilled).toBe(false);

    // DP 30% valid (UAT-PAY-01)
    const dpPay = await submitPayment({
      userId: renterUserId,
      payload: {
        bookingId,
        jenisPembayaran: JenisPembayaran.DP,
        metodePembayaran: MetodePembayaran.TRANSFER_BANK,
        jumlahBayar: 300000,
      },
      proofBuffer: VALID_PNG,
      proofOriginalName: "dp-valid.png",
    });

    const verifiedDp = await verifyPayment({
      adminUserId,
      paymentId: dpPay.id,
      payload: {
        statusPembayaran: StatusPembayaran.VALID,
        alasanPenolakan: "",
      },
    });
    expect(verifiedDp.summary.isDpFulfilled).toBe(true);
    expect(verifiedDp.summary.isPaidInFull).toBe(false);
    expect(verifiedDp.rental).not.toBeNull();
    rentalId = verifiedDp.rental!.id;

    // U-04 & U-06 / UAT-PAY-03: Serah terima HARUS DIBLOKIR karena belum disetujui & belum lunas
    const handoverPayload = {
      lokasiSerah: "Pool Samarinda",
      odometerAwal: 15000,
      bbmAwal: "Penuh (4/4)",
      perlengkapan: { stnk: true, kunci_utama: true },
      checklist: [
        { bagianKendaraan: "bodi_depan", kondisi: StatusKondisiItem.BAIK },
      ],
      persetujuanPenyewa: true,
      persetujuanPetugas: true,
      tandaTanganPenyewa: VALID_SIGNATURE,
      tandaTanganPetugas: VALID_SIGNATURE,
    };

    await expect(
      createInitialHandover({
        adminUserId,
        rentalId,
        payload: handoverPayload,
        photos: [
          {
            jenisFoto: JenisFotoInspeksi.DEPAN,
            buffer: VALID_PNG,
            originalName: "depan.png",
          },
        ],
      })
    ).rejects.toThrow(/Serah terima diblokir/);

    // Setujui verifikasi penyewa, masih belum lunas -> tetap diblokir (UAT-PAY-03)
    await decideCustomerVerification({
      adminUserId,
      customerId,
      payload: {
        hasilVerifikasi: StatusVerifikasi.DISETUJUI,
        catatanAdmin: "Dokumen lengkap.",
        dokumenUpdates: [],
      },
    });

    await expect(
      createInitialHandover({
        adminUserId,
        rentalId,
        payload: handoverPayload,
        photos: [
          {
            jenisFoto: JenisFotoInspeksi.DEPAN,
            buffer: VALID_PNG,
            originalName: "depan.png",
          },
        ],
      })
    ).rejects.toThrow(/belum lunas/i);
  });

  it("UAT-SER-01 (U-07), UAT-KEM-01 (U-08) & UAT-STAT-01 (U-10): pelunasan -> serah terima + e-sign + lock -> pengembalian + perbandingan + histori", async () => {
    // Pelunasan sisa Rp700.000
    const pelunasan = await submitPayment({
      userId: renterUserId,
      payload: {
        bookingId,
        jenisPembayaran: JenisPembayaran.PELUNASAN,
        metodePembayaran: MetodePembayaran.TRANSFER_BANK,
        jumlahBayar: 700000,
      },
      proofBuffer: VALID_PNG,
      proofOriginalName: "pelunasan.png",
    });

    const verifiedFull = await verifyPayment({
      adminUserId,
      paymentId: pelunasan.id,
      payload: { statusPembayaran: StatusPembayaran.VALID, alasanPenolakan: "" },
    });
    expect(verifiedFull.summary.isPaidInFull).toBe(true);

    // UAT-SER-01 (U-07): Serah terima awal + e-signature
    const handover = await createInitialHandover({
      adminUserId,
      rentalId,
      payload: {
        lokasiSerah: "Pool Samarinda",
        odometerAwal: 15000,
        bbmAwal: "Penuh (4/4)",
        perlengkapan: { stnk: true, kunci_utama: true },
        checklist: [
          { bagianKendaraan: "bodi_depan", kondisi: StatusKondisiItem.BAIK },
          { bagianKendaraan: "interior", kondisi: StatusKondisiItem.BAIK },
        ],
        persetujuanPenyewa: true,
        persetujuanPetugas: true,
        tandaTanganPenyewa: VALID_SIGNATURE,
        tandaTanganPetugas: VALID_SIGNATURE,
      },
      photos: [
        {
          jenisFoto: JenisFotoInspeksi.DEPAN,
          buffer: VALID_PNG,
          originalName: "awal-depan.png",
        },
      ],
    });
    expect(handover.rental.statusRental).toBe(StatusRental.AKTIF);
    expect(handover.serahTerima.tandaTanganPenyewaPath).toBeTruthy();

    // Pastikan data awal terkunci immutable
    await expect(assertInitialInspectionImmutable(rentalId)).rejects.toThrow(
      /dikunci/
    );

    const vehDuringRental = await prisma.kendaraan.findUnique({
      where: { id: vehicleId },
    });
    expect(vehDuringRental?.statusKendaraan).toBe(StatusKendaraan.DISEWA);

    // UAT-KEM-01 (U-08): Pengembalian dengan temuan lecet bodi depan
    const ret = await createReturnInspection({
      adminUserId,
      rentalId,
      payload: {
        tanggalKembali: new Date(
          Date.now() + 4 * 24 * 60 * 60 * 1000
        ).toISOString(),
        odometerAkhir: 15320,
        bbmAkhir: "Tiga Perempat (3/4)",
        perlengkapanAkhir: { stnk: true, kunci_utama: true },
        checklistAkhir: [
          {
            bagianKendaraan: "bodi_depan",
            kondisi: StatusKondisiItem.CATATAN,
            catatan: "Baret halus bumper kanan",
          },
          { bagianKendaraan: "interior", kondisi: StatusKondisiItem.BAIK },
        ],
        catatanKerusakan: "Baret halus bumper kanan depan.",
        denda: 150000,
        tindakLanjut: "Polishing bumper di bengkel rekanan.",
        statusDepositAkhir: StatusDeposit.DIPOTONG,
        masukPerawatan: true,
        persetujuanPenyewa: true,
        persetujuanPetugas: true,
        tandaTanganPenyewa: VALID_SIGNATURE,
        tandaTanganPetugas: VALID_SIGNATURE,
      },
      photos: [
        {
          jenisFoto: JenisFotoInspeksi.KERUSAKAN,
          buffer: VALID_PNG,
          originalName: "akhir-baret.png",
        },
      ],
    });
    expect(ret.rental.statusRental).toBe(StatusRental.DITUTUP);
    expect(ret.nextVehicleStatus).toBe(StatusKendaraan.PERAWATAN);

    // Verifikasi perbandingan awal vs akhir tidak menimpa data awal
    const comp = await getInspectionComparison(rentalId);
    expect(comp.odometerDelta).toBe(320);
    expect(comp.bbmChanged).toBe(true);
    expect(comp.fotoAwal).toHaveLength(1);
    expect(comp.fotoAkhir).toHaveLength(1);
    const bodiRow = comp.checklistComparison.find(
      (c) => c.bagianKendaraan === "bodi_depan"
    );
    expect(bodiRow?.awal.kondisi).toBe(StatusKondisiItem.BAIK);
    expect(bodiRow?.akhir?.kondisi).toBe(StatusKondisiItem.CATATAN);
    expect(bodiRow?.hasDifference).toBe(true);

    // UAT-STAT-01 (U-10): Pencarian histori konsisten berdasarkan plat nomor & status
    const history = await searchTransactionHistory({ query: "KT 8888 TST" });
    expect(history).toHaveLength(1);
    expect(history[0].statusBooking).toBe(StatusBooking.SELESAI);
    expect(history[0].kendaraan.statusKendaraan).toBe(StatusKendaraan.PERAWATAN);

    const audits = await prisma.auditLog.count();
    expect(audits).toBeGreaterThanOrEqual(6);
  });
});
