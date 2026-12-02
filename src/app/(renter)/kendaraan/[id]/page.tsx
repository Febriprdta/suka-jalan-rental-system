"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Label,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { DP_PERCENTAGE, STATUS_KENDARAAN_LABEL } from "@/lib/constants";

interface VehicleDetail {
  id: string;
  merk: string;
  tipe: string;
  tahun: number;
  nomorPolisi: string;
  warna: string;
  jumlahKursi: number;
  transmisi: string;
  bahanBakar: string;
  hargaHarian: number;
  nominalDeposit: number | null;
  statusKendaraan: string;
  fotoUtama: string | null;
  keterangan: string | null;
  kategori: { namaKategori: string; defaultDeposit: number };
  bookings: Array<{
    id: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    statusBooking: string;
  }>;
}

function toLocalDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function KendaraanDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [vehicle, setVehicle] = useState<VehicleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const defaultStart = useMemo(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInput(d);
  }, []);

  const defaultEnd = useMemo(() => {
    const d = new Date(Date.now() + 48 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInput(d);
  }, []);

  const [tanggalMulai, setTanggalMulai] = useState(defaultStart);
  const [tanggalSelesai, setTanggalSelesai] = useState(defaultEnd);
  const [catatan, setCatatan] = useState("");

  useEffect(() => {
    fetch(`/api/vehicles/${params.id}`)
      .then((r) => r.json())
      .then((d) => setVehicle(d.vehicle ?? null))
      .finally(() => setLoading(false));
  }, [params.id]);

  const estimate = useMemo(() => {
    if (!vehicle || !tanggalMulai || !tanggalSelesai) return null;
    const ms =
      new Date(tanggalSelesai).getTime() - new Date(tanggalMulai).getTime();
    const hours = ms / (1000 * 60 * 60);
    if (Number.isNaN(hours)) return null;
    const days = Math.max(1, Math.ceil(hours / 24));
    const total = days * vehicle.hargaHarian;
    const dp = Math.round(total * DP_PERCENTAGE);
    const deposit = vehicle.nominalDeposit ?? vehicle.kategori.defaultDeposit;
    return { hours, days, total, dp, deposit };
  }, [vehicle, tanggalMulai, tanggalSelesai]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!tanggalMulai || !tanggalSelesai) {
      setError("Tanggal mulai dan tanggal selesai wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kendaraanId: params.id,
          tanggalMulai: new Date(tanggalMulai).toISOString(),
          tanggalSelesai: new Date(tanggalSelesai).toISOString(),
          catatan,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setError(json.error ?? "Gagal mengajukan booking.");
        return;
      }
      router.push(`/booking/${json.booking.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-zinc-400">Memuat unit...</p>
    );
  }

  if (!vehicle) {
    return <Alert variant="error">Unit kendaraan tidak ditemukan.</Alert>;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/kendaraan"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 hover:underline"
      >
        <Icon8 name="arrow-left" className="text-base" /> Kembali ke Daftar Armada
      </Link>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card className="overflow-hidden">
            {vehicle.fotoUtama && (
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-black/60">
                <img
                  src={vehicle.fotoUtama}
                  alt={`${vehicle.merk} ${vehicle.tipe} ${vehicle.warna}`}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <CardHeader className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-orange-400">
                  {vehicle.kategori.namaKategori}
                </p>
                <h1 className="text-2xl font-bold text-white">
                  {vehicle.merk} {vehicle.tipe} ({vehicle.tahun})
                </h1>
                <p className="text-sm text-zinc-400">
                  Nomor Polisi:{" "}
                  <strong className="font-mono text-white">
                    {vehicle.nomorPolisi}
                  </strong>{" "}
                  • Warna: {vehicle.warna}
                </p>
              </div>
              <StatusBadge
                status={vehicle.statusKendaraan}
                label={STATUS_KENDARAAN_LABEL[vehicle.statusKendaraan]}
              />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
                <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
                  <p className="text-xs text-zinc-400">Tarif Harian</p>
                  <p className="font-bold text-orange-400">
                    {formatRupiah(vehicle.hargaHarian)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
                  <p className="text-xs text-zinc-400">Transmisi</p>
                  <p className="font-bold text-white">{vehicle.transmisi}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
                  <p className="text-xs text-zinc-400">Bahan Bakar</p>
                  <p className="font-bold text-white">{vehicle.bahanBakar}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
                  <p className="text-xs text-zinc-400">Kapasitas</p>
                  <p className="font-bold text-white">
                    {vehicle.jumlahKursi} Kursi
                  </p>
                </div>
              </div>

              {vehicle.keterangan && (
                <p className="text-sm text-zinc-300">{vehicle.keterangan}</p>
              )}

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Icon8 name="calendar-clock" className="text-lg text-orange-400" />
                  Jadwal Booking Aktif pada Unit Ini
                </h2>
                {vehicle.bookings.length === 0 ? (
                  <p className="text-xs text-emerald-300">
                    Tidak ada booking aktif yang bertabrakan. Unit siap dipesan.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-zinc-200">
                    {vehicle.bookings.map((b) => (
                      <li
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-orange-500/15 px-3 py-1.5 border border-orange-400/30"
                      >
                        <span>
                          {formatDateTime(b.tanggalMulai)} s.d.{" "}
                          {formatDateTime(b.tanggalSelesai)}
                        </span>
                        <StatusBadge status={b.statusBooking} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="border-orange-400/30">
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                Ajukan Booking Rental Lepas Kunci
              </h2>
              <p className="text-xs text-zinc-400">
                Durasi minimal 24 jam (1 hari). Sistem otomatis menolak jadwal
                bertabrakan.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBook} className="space-y-4">
                {error && <Alert variant="error">{error}</Alert>}

                {vehicle.statusKendaraan === "PERAWATAN" && (
                  <Alert variant="warning">
                    Unit sedang dalam perawatan dan tidak dapat dibooking saat ini.
                  </Alert>
                )}

                <div>
                  <Label htmlFor="mulai">Tanggal &amp; Jam Mulai *</Label>
                  <Input
                    id="mulai"
                    type="datetime-local"
                    value={tanggalMulai}
                    onChange={(e) => setTanggalMulai(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="selesai">Tanggal &amp; Jam Selesai *</Label>
                  <Input
                    id="selesai"
                    type="datetime-local"
                    value={tanggalSelesai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="catatan">Catatan / Rencana Rute (Opsional)</Label>
                  <Textarea
                    id="catatan"
                    rows={2}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Pemakaian dalam kota Samarinda - Balikpapan"
                  />
                </div>

                {estimate && (
                  <div className="rounded-xl border border-orange-400/35 bg-orange-500/15 p-3.5 text-sm space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-zinc-300">Durasi</span>
                      <strong
                        className={
                          estimate.hours < 24 ? "text-rose-300" : "text-white"
                        }
                      >
                        {estimate.hours < 24
                          ? `${estimate.hours.toFixed(1)} jam (< 24 jam!)`
                          : `${estimate.days} hari (${estimate.hours.toFixed(0)} jam)`}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-300">Total Kesepakatan</span>
                      <strong className="text-white">
                        {formatRupiah(estimate.total)}
                      </strong>
                    </div>
                    <div className="flex justify-between text-orange-300">
                      <span>DP Wajib (30%)</span>
                      <strong>{formatRupiah(estimate.dp)}</strong>
                    </div>
                    <div className="flex justify-between text-xs text-zinc-300 border-t border-white/15 pt-1.5">
                      <span>Deposit Jaminan (Referensi)</span>
                      <span>{formatRupiah(estimate.deposit)}</span>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    submitting || vehicle.statusKendaraan === "PERAWATAN"
                  }
                >
                  {submitting ? "Memproses Booking..." : "Kirim Pengajuan Booking"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
