import {
  BahanBakar,
  PrismaClient,
  RoleName,
  StatusKendaraan,
  Transmisi,
  UserStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database CV. Suka Jalan Indonesia (Development)...");

  const rolePenyewa = await prisma.role.upsert({
    where: { namaRole: RoleName.PENYEWA },
    update: {},
    create: {
      namaRole: RoleName.PENYEWA,
      deskripsi: "Pelanggan penyewa layanan rental kendaraan lepas kunci",
      hakAkses: {
        profile: ["read", "update"],
        documents: ["upload", "read_own"],
        vehicles: ["read"],
        bookings: ["create", "read_own"],
        rentals: ["read_own"],
      },
    },
  });

  const roleAdmin = await prisma.role.upsert({
    where: { namaRole: RoleName.ADMIN_OWNER },
    update: {},
    create: {
      namaRole: RoleName.ADMIN_OWNER,
      deskripsi: "Admin operasional dan Owner CV. Suka Jalan Indonesia",
      hakAkses: {
        all: true,
        verification: ["read", "decide"],
        fleet: ["create", "read", "update", "delete", "maintenance"],
        bookings: ["read", "update"],
        payments: ["read", "verify", "record"],
        handover: ["create", "read"],
        return: ["create", "read"],
        reports: ["read", "export"],
        auditLogs: ["read"],
      },
    },
  });

  const adminPass = await bcrypt.hash("AdminSukaJalan2026!", 12);
  await prisma.user.upsert({
    where: { email: "admin@sukajalan.id" },
    update: {},
    create: {
      roleId: roleAdmin.id,
      namaUser: "Admin Operasional Suka Jalan",
      email: "admin@sukajalan.id",
      passwordHash: adminPass,
      nomorHp: "081255500001",
      statusUser: UserStatus.AKTIF,
    },
  });

  const renterPass = await bcrypt.hash("PenyewaDemo2026!", 12);
  const demoUser = await prisma.user.upsert({
    where: { email: "penyewa.demo@example.test" },
    update: {},
    create: {
      roleId: rolePenyewa.id,
      namaUser: "Budi Santoso (Dummy)",
      email: "penyewa.demo@example.test",
      passwordHash: renterPass,
      nomorHp: "081255500101",
      statusUser: UserStatus.AKTIF,
    },
  });

  await prisma.customer.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      kodeCustomer: "SJI-CUST-0001",
      namaLengkap: "Budi Santoso (Dummy)",
      nik: "6472010101990001",
      nomorSim: "SIM-A-64720001",
      masaBerlakuSim: new Date("2029-12-31"),
      nomorHp: "081255500101",
      alamat: "Jl. Pahlawan No. 10, Samarinda, Kalimantan Timur",
      persetujuanDataAt: new Date(),
    },
  });

  const katMpv = await prisma.kategoriKendaraan.upsert({
    where: { namaKategori: "MPV Keluarga" },
    update: {},
    create: {
      namaKategori: "MPV Keluarga",
      deskripsi: "Kendaraan 7 penumpang nyaman untuk Samarinda, Balikpapan, dan IKN",
      defaultDeposit: 2500000,
    },
  });

  const katSuv = await prisma.kategoriKendaraan.upsert({
    where: { namaKategori: "SUV Tangguh" },
    update: {},
    create: {
      namaKategori: "SUV Tangguh",
      deskripsi: "SUV berkapasitas besar cocok untuk perjalanan luar kota & proyek Kaltim",
      defaultDeposit: 2500000,
    },
  });

  const katCity = await prisma.kategoriKendaraan.upsert({
    where: { namaKategori: "City Car" },
    update: {},
    create: {
      namaKategori: "City Car",
      deskripsi: "Mobil ringkas hemat bahan bakar untuk mobilitas dalam kota",
      defaultDeposit: 2000000,
    },
  });

  const vehicles = [
    {
      kategoriId: katMpv.id,
      merk: "Toyota",
      tipe: "Avanza 1.5 G CVT",
      tahun: 2024,
      nomorPolisi: "KT 1420 SJ",
      warna: "Putih Mutiara",
      jumlahKursi: 7,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.BENSIN,
      hargaHarian: 450000,
      nominalDeposit: 2500000,
      statusKendaraan: StatusKendaraan.TERSEDIA,
      fotoUtama: "/uploads/vehicles/avanza-white.jpg",
      keterangan: "Unit terawat, AC double blower, cocok lepas kunci Samarinda - IKN.",
    },
    {
      kategoriId: katMpv.id,
      merk: "Toyota",
      tipe: "Innova Reborn 2.4 V Diesel",
      tahun: 2023,
      nomorPolisi: "KT 1882 SJ",
      warna: "Hitam Metalik",
      jumlahKursi: 7,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.DIESEL,
      hargaHarian: 700000,
      nominalDeposit: 2500000,
      statusKendaraan: StatusKendaraan.TERSEDIA,
      fotoUtama: "/uploads/vehicles/innova-black.jpg",
      keterangan: "Kabin luas, irit solar, sangat nyaman untuk perjalanan dinas Kaltim.",
    },
    {
      kategoriId: katCity.id,
      merk: "Honda",
      tipe: "Brio RS CVT",
      tahun: 2024,
      nomorPolisi: "KT 1190 SJ",
      warna: "Abu-abu Modern",
      jumlahKursi: 5,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.BENSIN,
      hargaHarian: 350000,
      nominalDeposit: 2000000,
      statusKendaraan: StatusKendaraan.TERSEDIA,
      fotoUtama: "/uploads/vehicles/brio-grey.jpg",
      keterangan: "Lincah untuk dalam kota Samarinda & Tenggarong.",
    },
    {
      kategoriId: katSuv.id,
      merk: "Mitsubishi",
      tipe: "Pajero Sport Dakar 4x2",
      tahun: 2023,
      nomorPolisi: "KT 1775 SJ",
      warna: "Perak Metalik",
      jumlahKursi: 7,
      transmisi: Transmisi.OTOMATIS,
      bahanBakar: BahanBakar.DIESEL,
      hargaHarian: 1200000,
      nominalDeposit: 3000000,
      statusKendaraan: StatusKendaraan.PERAWATAN,
      fotoUtama: "/uploads/vehicles/pajero-silver.jpg",
      keterangan: "Sedang menjalani servis berkala 30.000 km (contoh DU-05 status perawatan).",
    },
  ];

  for (const v of vehicles) {
    await prisma.kendaraan.upsert({
      where: { nomorPolisi: v.nomorPolisi },
      update: { fotoUtama: v.fotoUtama },
      create: v,
    });
  }

  console.log("Seed development selesai.");
  console.log("Admin : admin@sukajalan.id / AdminSukaJalan2026!");
  console.log("Penyewa: penyewa.demo@example.test / PenyewaDemo2026!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
