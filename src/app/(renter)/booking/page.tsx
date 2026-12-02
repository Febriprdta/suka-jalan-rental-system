import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Button, Card, CardContent, StatusBadge } from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { STATUS_BOOKING_LABEL, STATUS_RENTAL_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.customerId) redirect("/admin/booking");

  const bookings = await prisma.booking.findMany({
    where: { customerId: user.customerId },
    orderBy: { tanggalBooking: "desc" },
    include: {
      kendaraan: true,
      rental: { include: { serahTerima: { select: { nomorBeritaAcara: true } } } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Booking &amp; Transaksi Saya
          </h1>
          <p className="text-sm text-zinc-400">
            Pantau status booking, pembayaran DP/pelunasan, serta berita acara
            serah terima Anda.
          </p>
        </div>
        <Link href="/kendaraan">
          <Button size="sm">
            <Icon8 name="plus" className="text-base" />
            Buat Booking Baru
          </Button>
        </Link>
      </div>

      {bookings.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm text-zinc-300">
              Anda belum memiliki pengajuan booking.
            </p>
            <Link href="/kendaraan">
              <Button size="sm">Pilih Armada Sekarang</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Card key={b.id} className="hover:border-orange-400/35">
              <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-orange-400">
                      {b.kodeBooking}
                    </span>
                    <StatusBadge
                      status={b.statusBooking}
                      label={STATUS_BOOKING_LABEL[b.statusBooking]}
                    />
                    {b.rental && (
                      <StatusBadge
                        status={b.rental.statusRental}
                        label={STATUS_RENTAL_LABEL[b.rental.statusRental]}
                      />
                    )}
                  </div>
                  <h2 className="text-base font-bold text-white">
                    {b.kendaraan.merk} {b.kendaraan.tipe} ({b.kendaraan.nomorPolisi})
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {formatDateTime(b.tanggalMulai)} s.d.{" "}
                    {formatDateTime(b.tanggalSelesai)} ({b.durasiHari} hari)
                  </p>
                  <p className="text-sm font-semibold text-zinc-200">
                    Total: {formatRupiah(b.totalKesepakatan)} • DP 30%:{" "}
                    <span className="text-orange-300">
                      {formatRupiah(b.nominalDpWajib)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={`/booking/${b.id}`}>
                    <Button variant="outline" size="sm">
                      Detail &amp; Pembayaran
                    </Button>
                  </Link>
                  {b.rental && (
                    <Link href={`/rental/${b.rental.id}`}>
                      <Button size="sm">Berita Acara &amp; Kondisi</Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
