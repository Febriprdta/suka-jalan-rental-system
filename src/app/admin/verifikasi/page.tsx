import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button, Card, CardContent, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { STATUS_VERIFIKASI_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminVerificationQueuePage() {
  const customers = await prisma.customer.findMany({
    orderBy: [{ statusVerifikasi: "asc" }, { updatedAt: "desc" }],
    include: {
      user: { select: { email: true } },
      dokumen: { select: { id: true, jenisDokumen: true, statusVerifikasi: true } },
      riwayatVerifikasi: {
        take: 1,
        orderBy: { tanggalVerifikasi: "desc" },
        include: { verifiedBy: { select: { namaUser: true } } },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Antrean Verifikasi Penyewa
        </h1>
        <p className="text-sm text-zinc-400">
          Pemeriksaan administratif KTP, SIM, dan dokumen pendukung penyewa lepas
          kunci.
        </p>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.05] text-xs uppercase text-zinc-300">
              <tr>
                <th className="px-4 py-3">Kode &amp; Nama Penyewa</th>
                <th className="px-4 py-3">Kontak</th>
                <th className="px-4 py-3">Dokumen</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Pemeriksaan Terakhir</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {customers.map((c) => {
                const lastVerif = c.riwayatVerifikasi[0];
                return (
                  <tr key={c.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{c.namaLengkap}</p>
                      <p className="font-mono text-xs text-orange-400">
                        {c.kodeCustomer}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      <p>{c.nomorHp}</p>
                      <p className="text-zinc-400">{c.user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-200">
                      {c.dokumen.length === 0
                        ? "Belum unggah"
                        : c.dokumen.map((d) => d.jenisDokumen).join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={c.statusVerifikasi}
                        label={STATUS_VERIFIKASI_LABEL[c.statusVerifikasi]}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-400">
                      {lastVerif ? (
                        <>
                          <p className="text-zinc-200">{lastVerif.verifiedBy.namaUser}</p>
                          <p>{formatDateTime(lastVerif.tanggalVerifikasi)}</p>
                        </>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/verifikasi/${c.id}`}>
                        <Button size="sm" variant="outline">
                          Periksa Dokumen
                        </Button>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
