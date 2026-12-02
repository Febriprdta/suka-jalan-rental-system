import Link from "next/link";
import { StatusBooking } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Button, Card, CardContent, StatusBadge } from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { STATUS_KENDARAAN_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function KendaraanListPage() {
  const vehicles = await prisma.kendaraan.findMany({
    orderBy: [{ statusKendaraan: "asc" }, { hargaHarian: "asc" }],
    include: {
      kategori: true,
      bookings: {
        where: {
          statusBooking: {
            in: [
              StatusBooking.DIAJUKAN,
              StatusBooking.MENUNGGU_DP,
              StatusBooking.DIKONFIRMASI,
            ],
          },
          tanggalSelesai: { gte: new Date() },
        },
        orderBy: { tanggalMulai: "asc" },
        select: { id: true, tanggalMulai: true, tanggalSelesai: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Daftar Armada &amp; Ketersediaan Jadwal
        </h1>
        <p className="text-sm text-zinc-400">
          Pilih unit kendaraan lepas kunci. Minimal sewa 24 jam (1 hari), DP 30%
          untuk mengunci jadwal, dan pelunasan wajib sebelum serah terima.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => {
          const deposit = v.nominalDeposit ?? v.kategori.defaultDeposit;
          return (
            <Card
              key={v.id}
              className="group flex flex-col overflow-hidden hover:border-orange-400/45"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-black/60">
                {v.fotoUtama ? (
                  <img
                    src={v.fotoUtama}
                    alt={`${v.merk} ${v.tipe} ${v.warna}`}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-500">
                    <Icon8 name="car" className="text-5xl" />
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <StatusBadge
                    status={v.statusKendaraan}
                    label={STATUS_KENDARAAN_LABEL[v.statusKendaraan]}
                  />
                </div>
              </div>

              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-orange-400">
                      {v.kategori.namaKategori}
                    </p>
                    <h2 className="text-lg font-bold text-white">
                      {v.merk} {v.tipe}
                    </h2>
                    <p className="text-xs text-zinc-400">
                      <span className="font-mono text-zinc-200">{v.nomorPolisi}</span>{" "}
                      • {v.warna} • {v.tahun}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs text-zinc-200">
                    <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] px-2.5 py-1.5 border border-white/10">
                      <Icon8 name="users" className="text-base text-orange-400" />
                      {v.jumlahKursi} Kursi
                    </div>
                    <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] px-2.5 py-1.5 border border-white/10">
                      <Icon8 name="car" className="text-base text-orange-400" />
                      {v.transmisi}
                    </div>
                    <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] px-2.5 py-1.5 border border-white/10">
                      <Icon8 name="fuel" className="text-base text-orange-400" />
                      {v.bahanBakar}
                    </div>
                  </div>

                  {v.keterangan && (
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {v.keterangan}
                    </p>
                  )}

                  <div className="rounded-xl bg-white/[0.04] p-3 text-xs space-y-1 border border-white/10">
                    <p className="flex items-center gap-1.5 font-semibold text-white">
                      <Icon8 name="calendar" className="text-base text-orange-400" />
                      Jadwal Terpakai Mendatang ({v.bookings.length})
                    </p>
                    {v.bookings.length === 0 ? (
                      <p className="text-emerald-300">
                        Belum ada jadwal booking aktif — bebas dipilih.
                      </p>
                    ) : (
                      <ul className="space-y-1 text-zinc-300">
                        {v.bookings.slice(0, 3).map((b) => (
                          <li key={b.id}>
                            • {formatDateTime(b.tanggalMulai)} s.d.{" "}
                            {formatDateTime(b.tanggalSelesai)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-3 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-lg font-extrabold text-orange-400">
                      {formatRupiah(v.hargaHarian)}
                      <span className="text-xs font-normal text-zinc-400">
                        {" "}
                        / hari
                      </span>
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Deposit referensi: {formatRupiah(deposit)}
                    </p>
                  </div>
                  <Link href={`/kendaraan/${v.id}`}>
                    <Button size="sm">Detail &amp; Booking</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
