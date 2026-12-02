import React from "react";
import { Card, CardContent, CardHeader, StatusBadge } from "./ui/primitives";
import { Icon8 } from "./ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  CHECKLIST_BAGIAN_KENDARAAN,
  DAFTAR_PERLENGKAPAN,
  STATUS_DEPOSIT_LABEL,
} from "@/lib/constants";

interface ComparisonProps {
  data: {
    rental: {
      id: string;
      statusDeposit: string;
      serahTerima: {
        tanggalSerah: string | Date;
        odometerAwal: number;
        bbmAwal: string;
      } | null;
      pengembalian: {
        tanggalKembali: string | Date;
        odometerAkhir: number;
        bbmAkhir: string;
        statusKondisiAkhir: string;
        catatanKerusakan: string | null;
        keterlambatanJam: number;
        denda: number;
        tindakLanjut: string | null;
        tandaTanganPenyewaPath: string | null;
        tandaTanganPetugasPath: string | null;
        petugas: { namaUser: string };
      } | null;
    };
    odometerDelta: number | null;
    bbmChanged: boolean;
    checklistComparison: Array<{
      bagianKendaraan: string;
      awal: { kondisi: string; catatan: string | null };
      akhir: { kondisi: string; catatan: string | null } | null;
      hasDifference: boolean;
    }>;
    perlengkapanComparison: Array<{
      key: string;
      awal: boolean;
      akhir: boolean | null;
      missingAtReturn: boolean;
    }>;
    fotoAwal: Array<{ id: string; jenisFoto: string; tanggalUpload: string | Date }>;
    fotoAkhir: Array<{ id: string; jenisFoto: string; tanggalUpload: string | Date }>;
  };
}

export function ConditionComparison({ data }: ComparisonProps) {
  const { rental } = data;
  if (!rental.serahTerima || !rental.pengembalian) return null;

  const bagianMap = new Map<string, string>(
    CHECKLIST_BAGIAN_KENDARAAN.map((i) => [i.key, i.label])
  );
  const perlengkapanMap = new Map<string, string>(
    DAFTAR_PERLENGKAPAN.map((i) => [i.key, i.label])
  );

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 bg-white/[0.04]">
        <div>
          <h3 className="text-base font-bold text-white">
            Perbandingan Kondisi Awal vs Kondisi Akhir (UAT-KEM-01)
          </h3>
          <p className="text-xs text-zinc-400">
            Data pemeriksaan awal tetap terkunci terpisah dari rekaman pemeriksaan akhir.
          </p>
        </div>
        <StatusBadge status={rental.pengembalian.statusKondisiAkhir} />
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-zinc-400">Odometer (Awal → Akhir)</p>
            <p className="text-sm font-bold text-white">
              {rental.serahTerima.odometerAwal.toLocaleString("id-ID")} →{" "}
              {rental.pengembalian.odometerAkhir.toLocaleString("id-ID")} km
            </p>
            <p className="text-xs font-medium text-orange-400">
              Selisih: +{data.odometerDelta?.toLocaleString("id-ID")} km
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-zinc-400">BBM (Awal → Akhir)</p>
            <p className="text-sm font-bold text-white">
              {rental.serahTerima.bbmAwal} → {rental.pengembalian.bbmAkhir}
            </p>
            <p
              className={`text-xs font-medium ${
                data.bbmChanged ? "text-orange-300" : "text-emerald-300"
              }`}
            >
              {data.bbmChanged ? "Terdapat perubahan level BBM" : "Sama seperti awal"}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-zinc-400">Keterlambatan &amp; Denda</p>
            <p className="text-sm font-bold text-white">
              {rental.pengembalian.keterlambatanJam} jam •{" "}
              {formatRupiah(rental.pengembalian.denda)}
            </p>
            <p className="text-xs text-zinc-400">
              Kembali: {formatDateTime(rental.pengembalian.tanggalKembali)}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <p className="text-xs text-zinc-400">Penyelesaian Deposit</p>
            <div className="mt-1">
              <StatusBadge
                status={rental.statusDeposit}
                label={STATUS_DEPOSIT_LABEL[rental.statusDeposit]}
              />
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Petugas: {rental.pengembalian.petugas.namaUser}
            </p>
          </div>
        </div>

        {(rental.pengembalian.catatanKerusakan ||
          rental.pengembalian.tindakLanjut) && (
          <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 p-4 text-sm text-rose-100 space-y-1">
            {rental.pengembalian.catatanKerusakan && (
              <p>
                <span className="font-semibold text-white">
                  Catatan Kerusakan/Selisih:{" "}
                </span>
                {rental.pengembalian.catatanKerusakan}
              </p>
            )}
            {rental.pengembalian.tindakLanjut && (
              <p>
                <span className="font-semibold text-white">Tindak Lanjut Admin: </span>
                {rental.pengembalian.tindakLanjut}
              </p>
            )}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.06] text-xs uppercase text-zinc-300">
              <tr>
                <th className="px-4 py-2.5">Bagian Kendaraan</th>
                <th className="px-4 py-2.5">Kondisi Awal</th>
                <th className="px-4 py-2.5">Kondisi Akhir</th>
                <th className="px-4 py-2.5">Indikasi Selisih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {data.checklistComparison.map((row) => (
                <tr
                  key={row.bagianKendaraan}
                  className={row.hasDifference ? "bg-orange-500/10" : ""}
                >
                  <td className="px-4 py-2.5 font-medium text-white">
                    {bagianMap.get(row.bagianKendaraan) ?? row.bagianKendaraan}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={row.awal.kondisi} />
                    {row.awal.catatan && (
                      <p className="mt-1 text-xs text-zinc-400">
                        {row.awal.catatan}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.akhir ? (
                      <>
                        <StatusBadge status={row.akhir.kondisi} />
                        {row.akhir.catatan && (
                          <p className="mt-1 text-xs text-zinc-300">
                            {row.akhir.catatan}
                          </p>
                        )}
                      </>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.hasDifference ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-300">
                        <Icon8 name="alert-triangle" className="text-base" /> Ada Perubahan
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                        <Icon8 name="check-circle" className="text-base" /> Konsisten
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold text-white">
            Perbandingan Perlengkapan
          </h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {data.perlengkapanComparison.map((p) => (
              <div
                key={p.key}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  p.missingAtReturn
                    ? "border-rose-400/45 bg-rose-500/15 text-rose-100"
                    : "border-white/10 bg-white/[0.04] text-zinc-200"
                }`}
              >
                <p className="font-semibold text-white">
                  {perlengkapanMap.get(p.key) ?? p.key}
                </p>
                <p className="mt-0.5 text-zinc-300">
                  Awal: {p.awal ? "Ada" : "Tidak"} • Akhir:{" "}
                  {p.akhir ? "Ada" : "Tidak"}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-sm font-semibold text-white">
              Foto Kondisi Awal ({data.fotoAwal.length})
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {data.fotoAwal.map((f) => (
                <div
                  key={f.id}
                  className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]"
                >
                  <img
                    src={`/api/files/inspection/${f.id}`}
                    alt={`Foto awal ${f.jenisFoto}`}
                    className="h-32 w-full object-cover"
                  />
                  <p className="px-2 py-1 text-[11px] font-medium text-zinc-200">
                    {f.jenisFoto}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-sm font-semibold text-white">
              Foto Kondisi Akhir ({data.fotoAkhir.length})
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {data.fotoAkhir.map((f) => (
                <div
                  key={f.id}
                  className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]"
                >
                  <img
                    src={`/api/files/inspection/${f.id}`}
                    alt={`Foto akhir ${f.jenisFoto}`}
                    className="h-32 w-full object-cover"
                  />
                  <p className="px-2 py-1 text-[11px] font-medium text-zinc-200">
                    {f.jenisFoto}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {(rental.pengembalian.tandaTanganPenyewaPath ||
          rental.pengembalian.tandaTanganPetugasPath) && (
          <div className="grid gap-4 border-t border-white/15 pt-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3 text-center">
              <p className="text-xs font-semibold uppercase text-orange-300">
                Tanda Tangan Penyewa (Pengembalian)
              </p>
              <div className="mx-auto my-2 inline-block rounded-lg bg-white p-2">
                <img
                  src={`/api/files/signature/return-renter__${rental.id}`}
                  alt="Tanda tangan penyewa pengembalian"
                  className="h-20 object-contain"
                />
              </div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3 text-center">
              <p className="text-xs font-semibold uppercase text-orange-300">
                Tanda Tangan Petugas (Pengembalian)
              </p>
              <div className="mx-auto my-2 inline-block rounded-lg bg-white p-2">
                <img
                  src={`/api/files/signature/return-officer__${rental.id}`}
                  alt="Tanda tangan petugas pengembalian"
                  className="h-20 object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
