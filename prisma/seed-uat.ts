import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import {
  BahanBakar,
  JenisDokumen,
  JenisPembayaran,
  MetodePembayaran,
  PrismaClient,
  RoleName,
  StatusBooking,
  StatusDeposit,
  StatusDokumen,
  StatusKendaraan,
  StatusPembayaran,
  StatusRental,
  StatusVerifikasi,
  Transmisi,
  UserStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

// Minimal valid 1x1 PNG buffer for dummy non-personal UAT assets
const DUMMY_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8cfc000000301010018dd8db00000000049454e44ae426082",
  "hex"
);

async function writeDummyPrivateFile(relPath: string): Promise<string> {
  const root = path.resolve(
    process.cwd(),
    process.env.PRIVATE_STORAGE_DIR || "./storage/uat-private"
  );
  const full = path.join(root, relPath);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, DUMMY_PNG);
  return relPath;
}

async function main() {
  console.log("Seeding lingkungan UAT (Data Uji Fiktif DU-01 s.d. DU-12)...");

  const rolePenyewa = await prisma.role.upsert({
    where: { namaRole: RoleName.PENYEWA },
    update: {},
    create: {
      namaRole: RoleName.PENYEWA,
      deskripsi: "Peran Penyewa Uji UAT",
      hakAkses: { scope: "own" },
    },
  });

  const roleAdmin = await prisma.role.upsert({
    where: { namaRole: RoleName.ADMIN_OWNER },
    update: {},
    create: {
      namaRole: RoleName.ADMIN_OWNER,
      deskripsi: "Peran Admin/Owner Uji UAT",
      hakAkses: { scope: "all" },
    },
  });

  // DU-04: Akun Admin/Owner uji
  const adminUser = await prisma.user.upsert({
    where: { email: "admin.uat@sukajalan.test" },
    update: {},
    create: {
      roleId: roleAdmin.id,
      namaUser: "Admin UAT Suka Jalan",
      email: "admin.uat@sukajalan.test",
      passwordHash: await bcrypt.hash("UatAdmin2026!", 12),
      nomorHp: "081200000004",
      statusUser: UserStatus.AKTIF,
    },
  });

  // DU-01: Penyewa Uji 1 (Disetujui, punya booking aktif untuk UAT-PAY-03 & UAT-SEC-01)
  const renter1User = await prisma.user.upsert({
    where: { email: "penyewa1.uat@example.test" },
    update: {},
    create: {
      roleId: rolePenyewa.id,
      namaUser: "Penyewa Uji Satu (DU-01)",
      email: "penyewa1.uat@example.test",
      passwordHash: await bcrypt.hash("UatPenyewa2026!", 12),
      nomorHp: "081200000001",
      statusUser: UserStatus.AKTIF,
    },
  });

  const customer1 = await prisma.customer.upsert({
    where: { userId: renter1User.id },
    update: {},
    create: {
      userId: renter1User.id,
      kodeCustomer: "UAT-CUST-01",
      namaLengkap: "Penyewa Uji Satu (DU-01)",
      nik: "6400000000000001",
      nomorSim: "SIM-UAT-0001",
      masaBerlakuSim: new Date("2029-12-31"),
      nomorHp: "081200000001",
      alamat: "Jl. Pengujian Dummy No. 1, Samarinda",
      statusVerifikasi: StatusVerifikasi.DISETUJUI,
      catatanVerifikasi: "Dokumen dummy lengkap untuk uji UAT.",
      persetujuanDataAt: new Date(),
    },
  });

  // DU-01b: Penyewa Uji 2 (untuk pengujian akses tanpa hak / IDOR UAT-SEC-01)
  const renter2User = await prisma.user.upsert({
    where: { email: "penyewa2.uat@example.test" },
    update: {},
    create: {
      roleId: rolePenyewa.id,
      namaUser: "Penyewa Uji Dua (DU-11)",
      email: "penyewa2.uat@example.test",
      passwordHash: await bcrypt.hash("UatPenyewa2026!", 12),
      nomorHp: "081200000002",
      statusUser: UserStatus.AKTIF,
    },
  });

  await prisma.customer.upsert({
    where: { userId: renter2User.id },
    update: {},
    create: {
      userId: renter2User.id,
      kodeCustomer: "UAT-CUST-02",
      namaLengkap: "Penyewa Uji Dua (DU-11)",
      nik: "6400000000000002",
      nomorSim: "SIM-UAT-0002",
      masaBerlakuSim: new Date("2029-12-31"),
      nomorHp: "081200000002",
      alamat: "Jl. Pengujian Dummy No. 2, Samarinda",
      statusVerifikasi: StatusVerifikasi.MENUNGGU,
      persetujuanDataAt: new Date(),
    },
  });

  // DU-02: Dokumen tiruan privat untuk customer1
  const ktpPath = await writeDummyPrivateFile("documents/uat-du02-ktp.png");
  const simPath = await writeDummyPrivateFile("documents/uat-du02-sim.png");

  const existingDocs = await prisma.dokumenPenyewa.count({
    where: { customerId: customer1.id },
  });
  if (existingDocs === 0) {
    await prisma.dokumenPenyewa.createMany({
      data: [
        {
          customerId: customer1.id,
          jenisDokumen: JenisDokumen.KTP,
          nomorDokumen: "6400000000000001",
          filePath: ktpPath,
          originalName: "ktp-dummy-du02.png",
          mimeType: "image/png",
          fileSize: DUMMY_PNG.length,
          statusVerifikasi: StatusDokumen.TERVERIFIKASI,
        },
        {
          customerId: customer1.id,
          jenisDokumen: JenisDokumen.SIM,
          nomorDokumen: "SIM-UAT-0001",
          filePath: simPath,
          originalName: "sim-dummy-du02.png",
          mimeType: "image/png",
          fileSize: DUMMY_PNG.length,
          statusVerifikasi: StatusDokumen.TERVERIFIKASI,
        },
      ],
    });
  }

  // DU-05: 1 unit TERSEDIA dan 1 unit berstatus PERAWATAN + 1 unit DIPESAN (siap uji UAT-PAY-03)
  const kategori = await prisma.kategoriKendaraan.upsert({
    where: { namaKategori: "MPV UAT" },
    update: {},
    create: {
      namaKategori: "MPV UAT",
      deskripsi: "Kategori unit untuk pengujian Beta Testing UAT",
      defaultDeposit: 2500000,
    },
  });

  await prisma.kendaraan.upsert({
    where: { nomorPolisi: "KT 9001 UAT" },
    update: { fotoUtama: "/uploads/vehicles/avanza-white.jpg" },
    create: {
      kategoriId: kategori.id,
      merk: "Toyota",
      tipe: "Avanza G (UAT Tersedia)",
      tahun: 2024,
      nomorPolisi: "KT 9001 UAT",
      warna: "Putih",
      jumlahKursi: 7,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.BENSIN,
      hargaHarian: 500000,
      nominalDeposit: 2500000,
      statusKendaraan: StatusKendaraan.TERSEDIA,
      fotoUtama: "/uploads/vehicles/avanza-white.jpg",
      keterangan: "DU-05: Unit tersedia untuk skenario UAT-ARM-01 & UAT-BOOK-01.",
    },
  });

  const unitDipesan = await prisma.kendaraan.upsert({
    where: { nomorPolisi: "KT 9002 UAT" },
    update: { fotoUtama: "/uploads/vehicles/innova-black.jpg" },
    create: {
      kategoriId: kategori.id,
      merk: "Toyota",
      tipe: "Innova Zenix (UAT DP Only)",
      tahun: 2024,
      nomorPolisi: "KT 9002 UAT",
      warna: "Hitam",
      jumlahKursi: 7,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.BENSIN,
      hargaHarian: 700000,
      nominalDeposit: 2500000,
      statusKendaraan: StatusKendaraan.DIPESAN,
      fotoUtama: "/uploads/vehicles/innova-black.jpg",
      keterangan: "DU-05/DU-08: Unit dengan booking baru bayar DP untuk uji UAT-PAY-03.",
    },
  });

  await prisma.kendaraan.upsert({
    where: { nomorPolisi: "KT 9003 UAT" },
    update: { fotoUtama: "/uploads/vehicles/pajero-silver.jpg" },
    create: {
      kategoriId: kategori.id,
      merk: "Honda",
      tipe: "HR-V (UAT Perawatan)",
      tahun: 2023,
      nomorPolisi: "KT 9003 UAT",
      warna: "Merah",
      jumlahKursi: 5,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.BENSIN,
      hargaHarian: 650000,
      nominalDeposit: 2500000,
      statusKendaraan: StatusKendaraan.PERAWATAN,
      fotoUtama: "/uploads/vehicles/pajero-silver.jpg",
      keterangan: "DU-05: Unit berstatus perawatan.",
    },
  });

  // Booking siap uji UAT-PAY-03 (DP 30% valid, belum lunas -> serah terima harus diblokir)
  const start = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 48 * 60 * 60 * 1000);
  const totalKesepakatan = 1400000;
  const dpAmount = 420000;

  const existingBooking = await prisma.booking.findUnique({
    where: { kodeBooking: "SJI-UAT-PAY03" },
  });

  if (!existingBooking) {
    const dpProof = await writeDummyPrivateFile("payments/uat-du09-dp-valid.png");
    const booking = await prisma.booking.create({
      data: {
        kodeBooking: "SJI-UAT-PAY03",
        customerId: customer1.id,
        kendaraanId: unitDipesan.id,
        tanggalMulai: start,
        tanggalSelesai: end,
        durasiHari: 2,
        totalKesepakatan,
        nominalDpWajib: dpAmount,
        nominalDepositWajib: 2500000,
        statusBooking: StatusBooking.DIKONFIRMASI,
        catatan: "Data uji UAT-PAY-03: DP 30% valid, pelunasan belum dibayar.",
      },
    });

    const rental = await prisma.rental.create({
      data: {
        kodeRental: "SJI-RNT-UAT03",
        bookingId: booking.id,
        hargaRental: totalKesepakatan,
        nominalDeposit: 2500000,
        statusDeposit: StatusDeposit.BELUM_BAYAR,
        totalBiaya: totalKesepakatan,
        statusRental: StatusRental.MENUNGGU_SERAH_TERIMA,
      },
    });

    await prisma.pembayaran.create({
      data: {
        bookingId: booking.id,
        rentalId: rental.id,
        nomorKwitansi: "KWT-UAT-DP001",
        jenisPembayaran: JenisPembayaran.DP,
        metodePembayaran: MetodePembayaran.TRANSFER_BANK,
        jumlahBayar: dpAmount,
        buktiPembayaranPath: dpProof,
        buktiMimeType: "image/png",
        statusPembayaran: StatusPembayaran.VALID,
        verifiedById: adminUser.id,
        verifiedAt: new Date(),
        keterangan: "DP 30% valid (DU-08)",
      },
    });
  }

  console.log("Seed UAT selesai.");
  console.log("Admin UAT    : admin.uat@sukajalan.test / UatAdmin2026!");
  console.log("Penyewa UAT 1: penyewa1.uat@example.test / UatPenyewa2026!");
  console.log("Penyewa UAT 2: penyewa2.uat@example.test / UatPenyewa2026!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
