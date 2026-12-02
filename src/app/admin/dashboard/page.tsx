import Link from "next/link";
import { getAdminDashboardStats } from "@/lib/services/report";
import { Card, CardContent, CardHeader, StatusBadge } from "@/components/ui/primitives";
import { Icon8, type Icon8Name } from "@/components/ui/icon8";
import { formatDateTime } from "@/lib/format";
import {
  STATUS_BOOKING_LABEL,
  STATUS_KENDARAAN_LABEL,
  STATUS_RENTAL_LABEL,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();

  const kpis: Array<{
    label: string;
    value: number;
    href: string;
    icon: Icon8Name;
  }> = [
    {
      label: "Antrean Verifikasi Penyewa",
      value: stats.pendingVerifications,
      href: "/admin/verifikasi",
      icon: "user-check",
    },
    {
      label: "Pembayaran Menunggu Validasi",
      value: stats.pendingPayments,
      href: "/admin/pembayaran",
      icon: "credit-card",
    },
    {
      label: "Menunggu Serah Terima",
      value: stats.waitingHandover,
      href: "/admin/booking",
      icon: "clipboard-check",
    },
    {
      label: "Rental Sedang Aktif",
      value: stats.activeRentals,
      href: "/admin/booking",
      icon: "car",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Dashboard Operasional Admin / Owner
        </h1>
        <p className="text-sm text-zinc-400">
          Ringkasan verifikasi penyewa, pembayaran manual, serah terima, dan status
          armada CV. Suka Jalan Indonesia.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href}>
            <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-400/50 hover:bg-white/[0.08]">
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-zinc-400">{k.label}</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    {k.value}
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-orange-400/35 bg-orange-500/15 text-orange-400">
                  <Icon8 name={k.icon} className="text-2xl" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Status Armada */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Status Armada Saat Ini
          </h2>
          <Link
            href="/admin/armada"
            className="text-xs font-semibold text-orange-400 hover:text-orange-300 hover:underline"
          >
            Kelola Armada →
          </Link>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(stats.fleetStatus).map(([status, count]) => (
              <div
                key={status}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
              >
                <StatusBadge
                  status={status}
                  label={STATUS_KENDARAAN_LABEL[status]}
                />
                <p className="mt-2 text-2xl font-bold text-white">{count}</p>
                <p className="text-xs text-zinc-400">unit</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              Booking &amp; Rental Terbaru
            </h2>
            <Link
              href="/admin/booking"
              className="text-xs font-semibold text-orange-400 hover:text-orange-300 hover:underline"
            >
              Semua Booking →
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-white/10 p-0">
            {stats.recentBookings.length === 0 ? (
              <p className="p-5 text-sm text-zinc-400">Belum ada booking.</p>
            ) : (
              stats.recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-white">
                      <span className="font-mono text-orange-400">
                        {b.kodeBooking}
                      </span>{" "}
                      — {b.customer.namaLengkap}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {b.kendaraan.merk} {b.kendaraan.tipe} ({b.kendaraan.nomorPolisi})
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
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
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
              <Icon8 name="shield-check" className="text-lg text-orange-400" />
              Jejak Perubahan Status (Audit Log)
            </h2>
            <Link
              href="/admin/audit-log"
              className="text-xs font-semibold text-orange-400 hover:text-orange-300 hover:underline"
            >
              Lihat Semua →
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-white/10 p-0">
            {stats.recentAudits.length === 0 ? (
              <p className="p-5 text-sm text-zinc-400">Belum ada aktivitas.</p>
            ) : (
              stats.recentAudits.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-orange-300">
                      {log.action} ({log.entityType})
                    </span>
                    <span className="text-zinc-400">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-zinc-200">{log.noteRedacted || "-"}</p>
                  <p className="text-zinc-400">
                    Petugas/Akun: {log.user?.namaUser ?? "Sistem"}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
