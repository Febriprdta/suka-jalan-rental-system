import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import { getOperationalReport } from "@/lib/services/report";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const format = searchParams.get("format");

    const report = await getOperationalReport({ startDate, endDate });

    if (format === "csv") {
      const header = [
        "Kode Booking",
        "Kode Rental",
        "Tanggal Booking",
        "Penyewa",
        "Kendaraan",
        "Nomor Polisi",
        "Durasi (Hari)",
        "Status Booking",
        "Status Rental",
        "Total Kesepakatan",
        "Denda",
      ].join(",");

      const rows = report.bookings.map((b) =>
        [
          b.kodeBooking,
          b.rental?.kodeRental ?? "-",
          b.tanggalBooking.toISOString(),
          `"${b.customer.namaLengkap.replace(/"/g, '""')}"`,
          `"${b.kendaraan.merk} ${b.kendaraan.tipe}"`,
          `"${b.kendaraan.nomorPolisi}"`,
          b.durasiHari,
          b.statusBooking,
          b.rental?.statusRental ?? "-",
          b.totalKesepakatan,
          b.rental?.biayaTambahan ?? 0,
        ].join(",")
      );

      const csv = [header, ...rows].join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="laporan-suka-jalan.csv"',
        },
      });
    }

    return NextResponse.json({ report });
  } catch (err) {
    return apiError(err);
  }
}
