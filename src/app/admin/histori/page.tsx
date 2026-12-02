"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  CardContent,
  Input,
  Select,
  StatusBadge,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  STATUS_BOOKING_LABEL,
  STATUS_KENDARAAN_LABEL,
  STATUS_RENTAL_LABEL,
} from "@/lib/constants";

interface HistoryItem {
  id: string;
  kodeBooking: string;
  tanggalBooking: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  totalKesepakatan: number;
  statusBooking: string;
  customer: { kodeCustomer: string; namaLengkap: string; nomorHp: string };
  kendaraan: {
    merk: string;
    tipe: string;
    nomorPolisi: string;
    statusKendaraan: string;
  };
  rental: {
    id: string;
    kodeRental: string;
    statusRental: string;
    serahTerima: { nomorBeritaAcara: string } | null;
    pengembalian: { statusKondisiAkhir: string; denda: number } | null;
  } | null;
}

export default function AdminHistoriPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q: string, st: string) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (st) sp.set("status", st);
      const res = await fetch(`/api/admin/history?${sp.toString()}`);
      const json = await res.json();
      setRows(json.history ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load("", "");
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Penelusuran Histori Transaksi &amp; Status Armada
        </h1>
        <p className="text-sm text-zinc-400">
          Cari riwayat transaksi berdasarkan nama penyewa, kode booking/rental, atau
          nomor polisi unit (UAT-STAT-01).
        </p>
      </div>

      <Card>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load(query, status);
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Icon8
                name="search"
                className="pointer-events-none absolute top-3 left-3 text-lg text-orange-400"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama penyewa, kode booking (SJI-BK...), atau plat nomor (KT...)..."
                className="pl-10"
              />
            </div>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="sm:w-52"
            >
              <option value="">Semua Status Booking</option>
              <option value="MENUNGGU_DP">Menunggu DP 30%</option>
              <option value="DIKONFIRMASI">Dikonfirmasi</option>
              <option value="SELESAI">Selesai</option>
              <option value="DIBATALKAN">Dibatalkan</option>
            </Select>
            <Button type="submit">Cari Histori</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <p className="p-6 text-center text-sm text-zinc-400">
              Memuat histori...
            </p>
          ) : rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-400">
              Tidak ada transaksi yang cocok dengan pencarian Anda.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.05] text-xs uppercase text-zinc-300">
                <tr>
                  <th className="px-4 py-3">Kode Booking / Rental</th>
                  <th className="px-4 py-3">Penyewa</th>
                  <th className="px-4 py-3">Unit &amp; Status Armada</th>
                  <th className="px-4 py-3">Status Transaksi</th>
                  <th className="px-4 py-3">Total / Denda</th>
                  <th className="px-4 py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.04]">
                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono font-bold text-orange-400">
                        {r.kodeBooking}
                      </p>
                      {r.rental && (
                        <p className="font-mono text-zinc-300">
                          {r.rental.kodeRental}
                        </p>
                      )}
                      <p className="text-zinc-400">
                        {formatDateTime(r.tanggalBooking)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-white">
                        {r.customer.namaLengkap}
                      </p>
                      <p className="text-zinc-400">{r.customer.kodeCustomer}</p>
                    </td>
                    <td className="px-4 py-3 text-xs space-y-1">
                      <p className="font-semibold text-white">
                        {r.kendaraan.merk} {r.kendaraan.tipe} (
                        {r.kendaraan.nomorPolisi})
                      </p>
                      <StatusBadge
                        status={r.kendaraan.statusKendaraan}
                        label={`Unit: ${STATUS_KENDARAAN_LABEL[r.kendaraan.statusKendaraan]}`}
                      />
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <div>
                        <StatusBadge
                          status={r.statusBooking}
                          label={STATUS_BOOKING_LABEL[r.statusBooking]}
                        />
                      </div>
                      {r.rental && (
                        <div>
                          <StatusBadge
                            status={r.rental.statusRental}
                            label={STATUS_RENTAL_LABEL[r.rental.statusRental]}
                          />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-white">
                        {formatRupiah(r.totalKesepakatan)}
                      </p>
                      {r.rental?.pengembalian &&
                        r.rental.pengembalian.denda > 0 && (
                          <p className="text-rose-300">
                            Denda: {formatRupiah(r.rental.pengembalian.denda)}
                          </p>
                        )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link href={`/booking/${r.id}`}>
                          <Button size="sm" variant="outline">
                            Booking
                          </Button>
                        </Link>
                        {r.rental && (
                          <Link
                            href={
                              r.rental.pengembalian
                                ? `/admin/rental/${r.rental.id}/pengembalian`
                                : `/admin/rental/${r.rental.id}/serah-terima`
                            }
                          >
                            <Button size="sm" variant="secondary">
                              Inspeksi
                            </Button>
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
