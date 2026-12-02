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
import { HandoverDocument } from "@/components/handover-document";
import {
  CHECKLIST_BAGIAN_KENDARAAN,
  DAFTAR_PERLENGKAPAN,
  LEVEL_BBM_OPTIONS,
  STATUS_RENTAL_LABEL,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";

const PHOTO_ANGLES = [
  { key: "DEPAN", label: "Foto Tampak Depan *" },
  { key: "BELAKANG", label: "Foto Tampak Belakang" },
  { key: "KIRI", label: "Foto Samping Kiri" },
  { key: "KANAN", label: "Foto Samping Kanan" },
  { key: "ODOMETER", label: "Foto Odometer & BBM" },
  { key: "INTERIOR", label: "Foto Interior" },
] as const;

interface RentalApiResp {
  rental: {
    id: string;
    kodeRental: string;
    hargaRental: number;
    nominalDeposit: number;
    statusDeposit: string;
    statusRental: string;
    booking: {
      id: string;
      kodeBooking: string;
      tanggalMulai: string;
      tanggalSelesai: string;
      durasiHari: number;
      customer: {
        kodeCustomer: string;
        namaLengkap: string;
        nomorHp: string;
        alamat: string | null;
        statusVerifikasi: string;
      };
      kendaraan: {
        merk: string;
        tipe: string;
        tahun: number;
        nomorPolisi: string;
        warna: string;
      };
    };
    serahTerima: {
      nomorBeritaAcara: string;
      tanggalSerah: string;
      lokasiSerah: string;
      odometerAwal: number;
      bbmAwal: string;
      perlengkapanJson: unknown;
      catatanAwal: string | null;
      persetujuanPenyewaAt: string | null;
      persetujuanPetugasAt: string | null;
      tandaTanganPenyewaPath: string | null;
      tandaTanganPetugasPath: string | null;
      petugas: { namaUser: string };
    } | null;
    kondisi: Array<{
      id: string;
      tahap: string;
      bagianKendaraan: string;
      kondisi: string;
      catatan: string | null;
    }>;
  };
  fotoAwal: Array<{
    id: string;
    jenisFoto: string;
    mimeType: string;
    tanggalUpload: string;
    keterangan: string | null;
  }>;
  eligibility: {
    eligible: boolean;
    reasons: string[];
  };
  paymentSummary: {
    totalKesepakatan: number;
    totalRentalPaidValid: number;
    sisaPelunasan: number;
    isPaidInFull: boolean;
  };
}

export default function AdminSerahTerimaPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<RentalApiResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [lokasiSerah, setLokasiSerah] = useState("Pool CV. Suka Jalan Samarinda");
  const [odometerAwal, setOdometerAwal] = useState("");
  const [bbmAwal, setBbmAwal] = useState<string>(LEVEL_BBM_OPTIONS[0]);
  const [catatanAwal, setCatatanAwal] = useState("");
  const [perlengkapan, setPerlengkapan] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(DAFTAR_PERLENGKAPAN.map((p) => [p.key, true]))
  );
  const [checklist, setChecklist] = useState<
    Array<{
      bagianKendaraan: string;
      kondisi: "BAIK" | "CATATAN" | "RUSAK";
      catatan: string;
    }>
  >(() =>
    CHECKLIST_BAGIAN_KENDARAAN.map((item) => ({
      bagianKendaraan: item.key,
      kondisi: "BAIK",
      catatan: "",
    }))
  );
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
    } finally {
      setLoading(false);
    }
  }, [params.id]);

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
      setError("Minimal 1 foto kondisi awal kendaraan wajib diunggah.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          lokasiSerah,
          odometerAwal: Number(odometerAwal),
          bbmAwal,
          catatanAwal,
          perlengkapan,
          checklist,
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

      const res = await fetch(`/api/admin/rentals/${params.id}/handover`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan serah terima.");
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
        Memuat data serah terima...
      </p>
    );
  }
  if (!data) {
    return <Alert variant="error">{error || "Data rental tidak ditemukan."}</Alert>;
  }

  const { rental, eligibility, paymentSummary } = data;
  const kondisiAwal = rental.kondisi.filter((k) => k.tahap === "AWAL");

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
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
          {rental.serahTerima && (
            <Link href={`/admin/rental/${rental.id}/pengembalian`}>
              <Button size="sm" variant="secondary">
                Proses Pengembalian →
              </Button>
            </Link>
          )}
        </div>
      </div>

      {msg && <Alert variant="success">{msg}</Alert>}

      {rental.serahTerima ? (
        <HandoverDocument
          rental={{ ...rental, serahTerima: rental.serahTerima }}
          kondisiAwal={kondisiAwal}
          fotoAwal={data.fotoAwal}
        />
      ) : (
        <>
          <div>
            <h1 className="text-2xl font-bold text-white">
              Serah Terima Awal &amp; Berita Acara Digital (
              <span className="font-mono text-orange-400">{rental.kodeRental}</span>)
            </h1>
            <p className="text-sm text-zinc-400">
              {rental.booking.customer.namaLengkap} • {rental.booking.kendaraan.merk}{" "}
              {rental.booking.kendaraan.tipe} ({rental.booking.kendaraan.nomorPolisi})
            </p>
          </div>

          {!eligibility.eligible && (
            <Alert
              variant="error"
              title="Serah Terima Diblokir Oleh Aturan Sistem (UAT-PAY-03 / KF-07)"
            >
              <ul className="list-disc pl-5 space-y-1">
                {eligibility.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/booking/${rental.booking.id}`}>
                  <Button size="sm" variant="secondary">
                    Catat / Cek Pembayaran (
                    {formatRupiah(paymentSummary.sisaPelunasan)} tersisa)
                  </Button>
                </Link>
                <Link href="/admin/pembayaran">
                  <Button size="sm" variant="outline">
                    Verifikasi Pembayaran
                  </Button>
                </Link>
              </div>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <Alert variant="error">{error}</Alert>}

            <Card>
              <CardHeader>
                <h2 className="text-base font-bold text-white">
                  1. Informasi Serah Terima, Odometer &amp; BBM Awal
                </h2>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="lokasi">Lokasi Serah Terima *</Label>
                  <Input
                    id="lokasi"
                    value={lokasiSerah}
                    onChange={(e) => setLokasiSerah(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="odo">Odometer Awal (km) *</Label>
                  <Input
                    id="odo"
                    type="number"
                    min={0}
                    value={odometerAwal}
                    onChange={(e) => setOdometerAwal(e.target.value)}
                    placeholder="Contoh: 24500"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="bbm">Level BBM Awal *</Label>
                  <Select
                    id="bbm"
                    value={bbmAwal}
                    onChange={(e) => setBbmAwal(e.target.value)}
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
                  2. Checklist Kondisi Awal Kendaraan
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
                        aria-label={`Kondisi ${item.label}`}
                        value={checklist[idx].kondisi}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = {
                            ...next[idx],
                            kondisi: e.target.value as
                              | "BAIK"
                              | "CATATAN"
                              | "RUSAK",
                          };
                          setChecklist(next);
                        }}
                      >
                        <option value="BAIK">Baik</option>
                        <option value="CATATAN">Ada Catatan / Lecet</option>
                        <option value="RUSAK">Rusak</option>
                      </Select>
                    </div>
                    <div className="sm:col-span-5">
                      <Input
                        placeholder="Catatan (opsional, mis. baret halus bumper)"
                        value={checklist[idx].catatan}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = { ...next[idx], catatan: e.target.value };
                          setChecklist(next);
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
                  3. Checklist Perlengkapan Kendaraan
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
                      checked={Boolean(perlengkapan[p.key])}
                      onChange={(e) =>
                        setPerlengkapan((prev) => ({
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
                  4. Unggah Foto Kondisi Awal (JPG/PNG, maks 5 MB per foto)
                </h2>
                <p className="text-xs text-zinc-400">
                  Disarankan melampirkan foto tampak depan, belakang, kiri, kanan,
                  serta odometer/BBM. Minimal 1 foto wajib dilampirkan.
                </p>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {PHOTO_ANGLES.map((angle) => (
                  <div key={angle.key}>
                    <Label htmlFor={`foto-${angle.key}`}>{angle.label}</Label>
                    <Input
                      id={`foto-${angle.key}`}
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
                <div className="sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="catatanAwal">Catatan Tambahan Kondisi Awal</Label>
                  <Textarea
                    id="catatanAwal"
                    rows={2}
                    value={catatanAwal}
                    onChange={(e) => setCatatanAwal(e.target.value)}
                    placeholder="Catat kerusakan eksisting atau kesepakatan khusus sebelum kunci diserahkan"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-bold text-white">
                  5. Persetujuan &amp; Tanda Tangan Elektronik (E-Signature)
                </h2>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <SignaturePad
                    label={`Tanda Tangan Penyewa (${rental.booking.customer.namaLengkap}) *`}
                    value={tandaTanganPenyewa}
                    onChange={setTandaTanganPenyewa}
                    helperText="Tanda tangan elektronik disimpan di penyimpanan privat terproteksi."
                  />
                  <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={persetujuanPenyewa}
                      onChange={(e) => setPersetujuanPenyewa(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                    />
                    <span>
                      Penyewa telah memeriksa kendaraan bersama petugas dan
                      menyetujui seluruh kondisi awal di atas.
                    </span>
                  </label>
                </div>

                <div className="space-y-3">
                  <SignaturePad
                    label="Tanda Tangan Petugas CV. Suka Jalan *"
                    value={tandaTanganPetugas}
                    onChange={setTandaTanganPetugas}
                    helperText="Petugas menyerahkan unit setelah seluruh syarat terpenuhi."
                  />
                  <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={persetujuanPetugas}
                      onChange={(e) => setPersetujuanPetugas(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                    />
                    <span>
                      Petugas mengonfirmasi kelengkapan administrasi, pelunasan, dan
                      dokumentasi awal kendaraan.
                    </span>
                  </label>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="lg"
                disabled={submitting || !eligibility.eligible}
              >
                <Icon8 name="lock" className="text-lg" />
                {submitting
                  ? "Menyimpan & Mengunci Berita Acara..."
                  : "Sahkan Serah Terima & Terbitkan Berita Acara"}
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
