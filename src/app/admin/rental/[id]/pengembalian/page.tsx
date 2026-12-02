"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Label,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { SignaturePad } from "@/components/signature-pad";
import { ConditionComparison } from "@/components/condition-comparison";
import {
  CHECKLIST_BAGIAN_KENDARAAN,
  DAFTAR_PERLENGKAPAN,
  LEVEL_BBM_OPTIONS,
  STATUS_RENTAL_LABEL,
} from "@/lib/constants";

const RETURN_PHOTO_ANGLES = [
  { key: "DEPAN", label: "Foto Akhir Depan *" },
  { key: "BELAKANG", label: "Foto Akhir Belakang" },
  { key: "KIRI", label: "Foto Akhir Kiri" },
  { key: "KANAN", label: "Foto Akhir Kanan" },
  { key: "ODOMETER", label: "Foto Odometer & BBM Akhir" },
  { key: "KERUSAKAN", label: "Foto Temuan Kerusakan (jika ada)" },
] as const;

function toLocalDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AdminPengembalianPage() {
  const params = useParams<{ id: string }>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [tanggalKembali, setTanggalKembali] = useState(() =>
    toLocalDateTimeInput(new Date())
  );
  const [odometerAkhir, setOdometerAkhir] = useState("");
  const [bbmAkhir, setBbmAkhir] = useState<string>(LEVEL_BBM_OPTIONS[0]);
  const [perlengkapanAkhir, setPerlengkapanAkhir] = useState<
    Record<string, boolean>
  >(() => Object.fromEntries(DAFTAR_PERLENGKAPAN.map((p) => [p.key, true])));
  const [checklistAkhir, setChecklistAkhir] = useState<
    Array<{
      bagianKendaraan: string;
      kondisi: "BAIK" | "CATATAN" | "RUSAK";
      catatan: string;
    }>
  >(() =>
    CHECKLIST_BAGIAN_KENDARAAN.map((i) => ({
      bagianKendaraan: i.key,
      kondisi: "BAIK",
      catatan: "",
    }))
  );
  const [catatanKerusakan, setCatatanKerusakan] = useState("");
  const [denda, setDenda] = useState("0");
  const [tindakLanjut, setTindakLanjut] = useState("");
  const [statusDepositAkhir, setStatusDepositAkhir] = useState("DIKEMBALIKAN");
  const [masukPerawatan, setMasukPerawatan] = useState(false);
  const [photoFiles, setPhotoFiles] = useState<Record<string, File | null>>({});
  const [persetujuanPenyewa, setPersetujuanPenyewa] = useState(false);
  const [persetujuanPetugas, setPersetujuanPetugas] = useState(false);
  const [tandaTanganPenyewa, setTandaTanganPenyewa] = useState("");
  const [tandaTanganPetugas, setTandaTanganPetugas] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rentals/${params.id}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memuat data rental.");
        return;
      }
      setData(json);
      if (json.rental?.serahTerima && !odometerAkhir) {
        setOdometerAkhir(String(json.rental.serahTerima.odometerAwal));
        setBbmAkhir(json.rental.serahTerima.bbmAwal);
      }
    } finally {
      setLoading(false);
    }
  }, [params.id, odometerAkhir]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");

    const selectedEntries = Object.entries(photoFiles).filter(
      ([, f]) => f !== null
    ) as Array<[string, File]>;
    if (selectedEntries.length === 0) {
      setError("Minimal 1 foto kondisi akhir wajib dilampirkan.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          tanggalKembali: new Date(tanggalKembali).toISOString(),
          odometerAkhir: Number(odometerAkhir),
          bbmAkhir,
          perlengkapanAkhir,
          checklistAkhir,
          catatanKerusakan,
          denda: Number(denda),
          tindakLanjut,
          statusDepositAkhir,
          masukPerawatan,
          persetujuanPenyewa,
          persetujuanPetugas,
          tandaTanganPenyewa,
          tandaTanganPetugas,
        })
      );

      for (const [angle, file] of selectedEntries) {
        fd.append("photos", file);
        fd.append("photoTypes", angle);
      }

      const res = await fetch(`/api/admin/rentals/${params.id}/return`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mencatat pengembalian.");
        return;
      }
      setMsg(json.message);
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-zinc-400">
        Memuat data pengembalian...
      </p>
    );
  }
  if (!data?.rental) {
    return <Alert variant="error">{error || "Data rental tidak ditemukan."}</Alert>;
  }

  const { rental } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/booking"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 hover:underline"
        >
          <Icon8 name="arrow-left" className="text-base" /> Kembali ke Daftar
          Booking &amp; Rental
        </Link>
        <div className="flex gap-2">
          <StatusBadge
            status={rental.statusRental}
            label={STATUS_RENTAL_LABEL[rental.statusRental]}
          />
          <Link href={`/admin/rental/${rental.id}/serah-terima`}>
            <Button size="sm" variant="outline">
              Lihat Berita Acara Awal
            </Button>
          </Link>
        </div>
      </div>

      {msg && <Alert variant="success">{msg}</Alert>}

      {!rental.serahTerima ? (
        <Alert variant="warning">
          Serah terima awal belum dicatat untuk rental ini. Selesaikan serah terima
          awal terlebih dahulu sebelum mencatat pengembalian.
        </Alert>
      ) : rental.pengembalian ? (
        <ConditionComparison data={data} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Pencatatan Pengembalian &amp; Pemeriksaan Akhir (
              <span className="font-mono text-orange-400">{rental.kodeRental}</span>)
            </h1>
            <p className="text-sm text-zinc-400">
              {rental.booking.customer.namaLengkap} • {rental.booking.kendaraan.merk}{" "}
              {rental.booking.kendaraan.tipe} ({rental.booking.kendaraan.nomorPolisi})
              — Odometer Awal:{" "}
              <strong className="text-white">
                {rental.serahTerima.odometerAwal.toLocaleString("id-ID")} km
              </strong>
              , BBM Awal:{" "}
              <strong className="text-white">{rental.serahTerima.bbmAwal}</strong>
            </p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                1. Waktu Kembali, Odometer &amp; BBM Akhir
              </h2>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="tglKembali">Waktu Pengembalian *</Label>
                <Input
                  id="tglKembali"
                  type="datetime-local"
                  value={tanggalKembali}
                  onChange={(e) => setTanggalKembali(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="odoAkhir">
                  Odometer Akhir (min {rental.serahTerima.odometerAwal} km) *
                </Label>
                <Input
                  id="odoAkhir"
                  type="number"
                  min={rental.serahTerima.odometerAwal}
                  value={odometerAkhir}
                  onChange={(e) => setOdometerAkhir(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="bbmAkhir">Level BBM Akhir *</Label>
                <Select
                  id="bbmAkhir"
                  value={bbmAkhir}
                  onChange={(e) => setBbmAkhir(e.target.value)}
                >
                  {LEVEL_BBM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                2. Checklist Kondisi Akhir (Disimpan Terpisah dari Kondisi Awal)
              </h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {CHECKLIST_BAGIAN_KENDARAAN.map((item, idx) => (
                <div
                  key={item.key}
                  className="grid items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-12"
                >
                  <p className="text-sm font-semibold text-white sm:col-span-4">
                    {item.label}
                  </p>
                  <div className="sm:col-span-3">
                    <Select
                      aria-label={`Kondisi akhir ${item.label}`}
                      value={checklistAkhir[idx].kondisi}
                      onChange={(e) => {
                        const next = [...checklistAkhir];
                        next[idx] = {
                          ...next[idx],
                          kondisi: e.target.value as "BAIK" | "CATATAN" | "RUSAK",
                        };
                        setChecklistAkhir(next);
                      }}
                    >
                      <option value="BAIK">Baik</option>
                      <option value="CATATAN">Ada Catatan / Lecet Baru</option>
                      <option value="RUSAK">Rusak</option>
                    </Select>
                  </div>
                  <div className="sm:col-span-5">
                    <Input
                      placeholder="Catatan temuan akhir (opsional)"
                      value={checklistAkhir[idx].catatan}
                      onChange={(e) => {
                        const next = [...checklistAkhir];
                        next[idx] = { ...next[idx], catatan: e.target.value };
                        setChecklistAkhir(next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                3. Perlengkapan Saat Pengembalian
              </h2>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {DAFTAR_PERLENGKAPAN.map((p) => (
                <label
                  key={p.key}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-zinc-200 cursor-pointer hover:border-orange-400/40"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(perlengkapanAkhir[p.key])}
                    onChange={(e) =>
                      setPerlengkapanAkhir((prev) => ({
                        ...prev,
                        [p.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
                <Icon8 name="upload" className="text-xl text-orange-400" />
                4. Foto Pembanding Kondisi Akhir, Denda &amp; Penyelesaian Deposit
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {RETURN_PHOTO_ANGLES.map((angle) => (
                  <div key={angle.key}>
                    <Label htmlFor={`rfoto-${angle.key}`}>{angle.label}</Label>
                    <Input
                      id={`rfoto-${angle.key}`}
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={(e) =>
                        setPhotoFiles((prev) => ({
                          ...prev,
                          [angle.key]: e.target.files?.[0] ?? null,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="catatanKerusakan">
                    Catatan Kerusakan / Selisih Kondisi
                  </Label>
                  <Textarea
                    id="catatanKerusakan"
                    rows={2}
                    value={catatanKerusakan}
                    onChange={(e) => setCatatanKerusakan(e.target.value)}
                    placeholder="Kosongkan jika kendaraan kembali sesuai kondisi awal"
                  />
                </div>
                <div>
                  <Label htmlFor="tindakLanjut">Tindak Lanjut Admin</Label>
                  <Textarea
                    id="tindakLanjut"
                    rows={2}
                    value={tindakLanjut}
                    onChange={(e) => setTindakLanjut(e.target.value)}
                    placeholder="Mis. perbaikan bumper di bengkel rekanan / deposit dikembalikan penuh"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="denda">Denda / Biaya Tambahan (Rp)</Label>
                  <Input
                    id="denda"
                    type="number"
                    min={0}
                    value={denda}
                    onChange={(e) => setDenda(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="statusDeposit">Status Penyelesaian Deposit</Label>
                  <Select
                    id="statusDeposit"
                    value={statusDepositAkhir}
                    onChange={(e) => setStatusDepositAkhir(e.target.value)}
                  >
                    <option value="DIKEMBALIKAN">Dikembalikan Penuh</option>
                    <option value="DIPOTONG">Dipotong Kerusakan/Denda</option>
                    <option value="DITERIMA">Masih Ditahan Sementara</option>
                    <option value="BELUM_BAYAR">Belum Ada Deposit</option>
                  </Select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={masukPerawatan}
                      onChange={(e) => setMasukPerawatan(e.target.checked)}
                      className="h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                    />
                    <span>Ubah status unit ke Perawatan</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-white">
                5. Tanda Tangan Elektronik Pengembalian
              </h2>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <SignaturePad
                  label="Tanda Tangan Penyewa (Pengembalian) *"
                  value={tandaTanganPenyewa}
                  onChange={setTandaTanganPenyewa}
                />
                <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={persetujuanPenyewa}
                    onChange={(e) => setPersetujuanPenyewa(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                  />
                  <span>
                    Penyewa menyetujui hasil pemeriksaan kondisi akhir kendaraan.
                  </span>
                </label>
              </div>

              <div className="space-y-3">
                <SignaturePad
                  label="Tanda Tangan Petugas (Pengembalian) *"
                  value={tandaTanganPetugas}
                  onChange={setTandaTanganPetugas}
                />
                <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={persetujuanPetugas}
                    onChange={(e) => setPersetujuanPetugas(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                  />
                  <span>
                    Petugas menyatakan pemeriksaan akhir telah dilakukan dan unit
                    telah diterima kembali.
                  </span>
                </label>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={submitting}>
              <Icon8 name="check-circle" className="text-lg" />
              {submitting
                ? "Menyimpan Pengembalian..."
                : "Selesaikan Pengembalian & Tampilkan Perbandingan"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
