import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { namaUser: true, email: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Audit Log Perubahan Status (KF-15 &amp; KNF-08)
        </h1>
        <p className="text-sm text-zinc-400">
          Jejak kronologis pengguna, waktu, dan perubahan status penting tanpa
          menyimpan nomor identitas atau lokasi berkas sensitif secara terbuka.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-white">
            100 Aktivitas Terakhir
          </h2>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.05] uppercase text-zinc-300">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Aktor</th>
                <th className="px-4 py-3">Entitas &amp; Aksi</th>
                <th className="px-4 py-3">Transisi Status</th>
                <th className="px-4 py-3">Catatan (Tersanitasi)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-2.5 whitespace-nowrap text-zinc-400">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-semibold text-white">
                      {log.user?.namaUser ?? "Sistem"}
                    </p>
                    <p className="text-zinc-400">{log.user?.email ?? "-"}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-mono font-semibold text-orange-400">
                      {log.action}
                    </span>
                    <p className="text-zinc-400">{log.entityType}</p>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-zinc-200">
                    {log.oldStatus ?? "-"} → {log.newStatus ?? "-"}
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300">
                    {log.noteRedacted ?? "-"}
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
