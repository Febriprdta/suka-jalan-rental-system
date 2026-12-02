import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { assertCanAccessCustomer, HttpError } from "@/lib/rbac";
import { getInspectionComparison } from "@/lib/services/return";
import { Alert, StatusBadge } from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { HandoverDocument } from "@/components/handover-document";
import { ConditionComparison } from "@/components/condition-comparison";
import { STATUS_RENTAL_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function RenterRentalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;

  try {
    const comparison = await getInspectionComparison(id);
    assertCanAccessCustomer(user, comparison.rental.booking.customerId);

    const { rental } = comparison;
    const kondisiAwal = rental.kondisi.filter((k) => k.tahap === "AWAL");

    return (
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/booking"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 hover:underline"
          >
            <Icon8 name="arrow-left" className="text-base" /> Kembali ke Booking Saya
          </Link>
          <StatusBadge
            status={rental.statusRental}
            label={STATUS_RENTAL_LABEL[rental.statusRental]}
          />
        </div>

        {!rental.serahTerima ? (
          <Alert variant="info" title="Menunggu Serah Terima Awal">
            Berita acara serah terima digital akan tampil di sini setelah verifikasi
            dokumen disetujui, pembayaran lunas, dan petugas mencatat pemeriksaan awal
            kendaraan bersama Anda.
          </Alert>
        ) : (
          <HandoverDocument
            rental={{ ...rental, serahTerima: rental.serahTerima }}
            kondisiAwal={kondisiAwal}
            fotoAwal={comparison.fotoAwal}
          />
        )}

        {rental.pengembalian && <ConditionComparison data={comparison} />}
      </div>
    );
  } catch (err) {
    if (err instanceof HttpError && err.status === 403) {
      return (
        <Alert variant="error" title="Akses Ditolak (403)">
          Anda tidak memiliki hak akses untuk melihat transaksi rental milik penyewa lain.
        </Alert>
      );
    }
    return (
      <Alert variant="error">
        Data transaksi rental tidak ditemukan atau gagal dimuat.
      </Alert>
    );
  }
}
