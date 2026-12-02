"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Label,
  StatusBadge,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { STATUS_BOOKING_LABEL } from "@/lib/constants";

interface ReportData {
  periode: string;
  totalPendapatan: number;
  countByStatus: {
    total: number;
    dikonfirmasi: number;
    selesai: number;
    dibatalkan: number;
  };
  bookings: Array<{
    id: string;
    kodeBooking: string;
    tanggalBooking: string;
    durasiHari: number;
    totalKesepakatan: number;
    statusBooking: string;
    customer: { namaLengkap: string };
    kendaraan: { merk: string; tipe: string; nomorPolisi: string };
    rental: { kodeRental: string; biayaTambahan: number } | null;
  }>;
}

export default function AdminLaporanPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<ReportData | null>(null);

  const load = useCallback(async (start: string, end: string) => {
    const sp = new URLSearchParams();
    if (start) sp.set("startDate", start);
    if (end) sp.set("endDate", end);
    const res = await fetch(`/api/admin/reports?${sp.toString()}`);
    const json = await res.json();
    setReport(json.report ?? null);
  }, []);

  useEffect(() => {
    load("", "");
  }, [load]);

  const csvUrl = `/api/admin/reports?format=csv${
    startDate ? `&startDate=${startDate}` : ""
  }${endDate ? `&endDate=${endDate}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Ringkasan Transaksi &amp; Laporan Operasional (KF-14)
          </h1>
          <p className="text-sm text-zinc-400">
            Rekap order, pendapatan pembayaran terverifikasi, dan ekspor CSV per
            periode.
          </p>
        </div>
        <a href={csvUrl}>
          <Button variant="secondary" size="sm">
            <Icon8 name="download" className="text-base" /> Ekspor CSV
          </Button>
        </a>
      </div>

      <Card>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load(startDate, endDate);
            }}
            className="grid gap-3 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <Label htmlFor="start">Dari Tanggal</Label>
              <Input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="end">Sampai Tanggal</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <Button type="submit">Terapkan Periode</Button>
          </form>
        </CardContent>
      </Card>

      {report && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent>
                <p className="text-xs text-zinc-400">Pendapatan Terverifikasi</p>
                <p className="mt-1 text-2xl font-extrabold text-orange-400">
                  {formatRupiah(report.totalPendapatan)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs text-zinc-400">Total Booking</p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {report.countByStatus.total}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs text-zinc-400">Dikonfirmasi / Aktif</p>
                <p className="mt-1 text-2xl font-extrabold text-orange-300">
                  {report.countByStatus.dikonfirmasi}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs text-zinc-400">Transaksi Selesai</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-300">
                  {report.countByStatus.selesai}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                Rincian Transaksi — {report.periode}
              </h2>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.05] text-xs uppercase text-zinc-300">
                  <tr>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Penyewa</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Kesepakatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {report.bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.04]">
                      <td className="px-4 py-2.5 font-mono text-xs font-bold text-orange-400">
                        {b.kodeBooking}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-400">
                        {formatDateTime(b.tanggalBooking)}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-white">
                        {b.customer.namaLengkap}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-300">
                        {b.kendaraan.merk} {b.kendaraan.tipe} (
                        {b.kendaraan.nomorPolisi})
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          status={b.statusBooking}
                          label={STATUS_BOOKING_LABEL[b.statusBooking]}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-white">
                        {formatRupiah(b.totalKesepakatan)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
