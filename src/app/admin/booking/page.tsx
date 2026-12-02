import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button, Card, CardContent, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  STATUS_BOOKING_LABEL,
  STATUS_RENTAL_LABEL,
  STATUS_VERIFIKASI_LABEL,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const bookings = await prisma.booking.findMany({
    orderBy: { tanggalBooking: "desc" },
    include: {
      customer: true,
      kendaraan: true,
      rental: {
        include: {
          serahTerima: { select: { nomorBeritaAcara: true } },
          pengembalian: { select: { id: true } },
        },
      },
      pembayaran: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Kelola Booking, Serah Terima &amp; Pengembalian
        </h1>
        <p className="text-sm text-zinc-400">
          Pantau seluruh transaksi dari booking hingga serah terima awal dan
          pemeriksaan pengembalian akhir.
        </p>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.05] text-xs uppercase text-zinc-300">
              <tr>
                <th className="px-4 py-3">Kode &amp; Penyewa</th>
                <th className="px-4 py-3">Unit &amp; Periode</th>
                <th className="px-4 py-3">Biaya &amp; DP 30%</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold text-orange-400">
                      {b.kodeBooking}
                    </p>
                    <p className="font-semibold text-white">
                      {b.customer.namaLengkap}
                    </p>
                    <div className="mt-1">
                      <StatusBadge
                        status={b.customer.statusVerifikasi}
                        label={`Verif: ${STATUS_VERIFIKASI_LABEL[b.customer.statusVerifikasi]}`}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-300">
                    <p className="font-semibold text-white">
                      {b.kendaraan.merk} {b.kendaraan.tipe} ({b.kendaraan.nomorPolisi})
                    </p>
                    <p>{formatDateTime(b.tanggalMulai)}</p>
                    <p>s.d. {formatDateTime(b.tanggalSelesai)} ({b.durasiHari} hr)</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-white">
                      Total: {formatRupiah(b.totalKesepakatan)}
                    </p>
                    <p className="text-orange-300">
                      DP 30%: {formatRupiah(b.nominalDpWajib)}
                    </p>
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <div>
                      <StatusBadge
                        status={b.statusBooking}
                        label={STATUS_BOOKING_LABEL[b.statusBooking]}
                      />
                    </div>
                    {b.rental && (
                      <div>
                        <StatusBadge
                          status={b.rental.statusRental}
                          label={STATUS_RENTAL_LABEL[b.rental.statusRental]}
                        />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link href={`/booking/${b.id}`}>
                        <Button size="sm" variant="outline">
                          Pembayaran
                        </Button>
                      </Link>
                      {b.rental && !b.rental.serahTerima && (
                        <Link href={`/admin/rental/${b.rental.id}/serah-terima`}>
                          <Button size="sm">Serah Terima</Button>
                        </Link>
                      )}
                      {b.rental && b.rental.serahTerima && !b.rental.pengembalian && (
                        <>
                          <Link href={`/admin/rental/${b.rental.id}/serah-terima`}>
                            <Button size="sm" variant="outline">
                              Berita Acara
                            </Button>
                          </Link>
                          <Link href={`/admin/rental/${b.rental.id}/pengembalian`}>
                            <Button size="sm" variant="secondary">
                              Pengembalian
                            </Button>
                          </Link>
                        </>
                      )}
                      {b.rental && b.rental.pengembalian && (
                        <Link href={`/admin/rental/${b.rental.id}/pengembalian`}>
                          <Button size="sm" variant="outline">
                            Perbandingan
                          </Button>
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
