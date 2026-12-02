"use client";

import React, { useCallback, useEffect, useState } from "react";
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
  Select,
  StatusBadge,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { SecureFilePreview } from "@/components/secure-file-preview";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  JENIS_PEMBAYARAN_LABEL,
  STATUS_BOOKING_LABEL,
  STATUS_PEMBAYARAN_LABEL,
  STATUS_RENTAL_LABEL,
} from "@/lib/constants";
import type { PaymentSettingsDTO } from "@/lib/services/payment-settings";

interface BookingDetailResp {
  booking: {
    id: string;
    kodeBooking: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    durasiHari: number;
    totalKesepakatan: number;
    nominalDpWajib: number;
    nominalDepositWajib: number;
    statusBooking: string;
    catatan: string | null;
    customer: { namaLengkap: string; statusVerifikasi: string };
    kendaraan: {
      merk: string;
      tipe: string;
      nomorPolisi: string;
      warna: string;
      fotoUtama: string | null;
    };
    rental: {
      id: string;
      kodeRental: string;
      statusRental: string;
      statusDeposit: string;
    } | null;
    pembayaran: Array<{
      id: string;
      nomorKwitansi: string | null;
      jenisPembayaran: string;
      metodePembayaran: string;
      jumlahBayar: number;
      buktiMimeType: string | null;
      buktiPembayaranPath: string | null;
      statusPembayaran: string;
      alasanPenolakan: string | null;
      tanggalPembayaran: string;
      verifiedAt: string | null;
      verifiedBy: { namaUser: string } | null;
    }>;
  };
  paymentSummary: {
    totalKesepakatan: number;
    nominalDpWajib: number;
    nominalDepositWajib: number;
    totalDpValid: number;
    totalRentalPaidValid: number;
    totalDepositValid: number;
    sisaPelunasan: number;
    isDpFulfilled: boolean;
    isPaidInFull: boolean;
    isDepositReceived: boolean;
  };
}

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<BookingDetailResp | null>(null);
  const [settings, setSettings] = useState<PaymentSettingsDTO | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [jenisPembayaran, setJenisPembayaran] = useState("DP");
  const [metodePembayaran, setMetodePembayaran] = useState("TRANSFER_BANK");
  const [jumlahBayar, setJumlahBayar] = useState("");
  const [bukti, setBukti] = useState<File | null>(null);
  const [payErr, setPayErr] = useState("");
  const [payMsg, setPayMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bookRes, setRes] = await Promise.all([
        fetch(`/api/bookings/${params.id}`),
        fetch("/api/payment-settings"),
      ]);

      if (bookRes.status === 401) {
        router.push("/login");
        return;
      }
      const [json, setJson] = await Promise.all([bookRes.json(), setRes.json()]);
      if (!bookRes.ok) {
        setError(json.error ?? "Gagal memuat detail booking.");
        return;
      }
      setData(json);
      if (setJson.settings) {
        setSettings(setJson.settings);
      }

      if (!jumlahBayar) {
        const defaultAmt = json.paymentSummary.isDpFulfilled
          ? json.paymentSummary.sisaPelunasan || json.booking.nominalDepositWajib
          : json.booking.nominalDpWajib;
        setJumlahBayar(String(defaultAmt));
        if (json.paymentSummary.isDpFulfilled && !json.paymentSummary.isPaidInFull) {
          setJenisPembayaran("PELUNASAN");
        }
      }
    } finally {
      setLoading(false);
    }
  }, [params.id, router, jumlahBayar]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    setPayErr("");
    setPayMsg("");

    if (!jumlahBayar || Number(jumlahBayar) <= 0) {
      setPayErr("Nominal pembayaran harus lebih dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("bookingId", params.id);
      fd.append("jenisPembayaran", jenisPembayaran);
      fd.append("metodePembayaran", metodePembayaran);
      fd.append("jumlahBayar", jumlahBayar);
      if (bukti) fd.append("bukti", bukti);

      const res = await fetch("/api/payments", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setPayErr(json.error ?? "Gagal mengirim bukti pembayaran.");
        return;
      }
      setPayMsg(json.message);
      setBukti(null);
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-zinc-400">Memuat laman checkout...</p>
    );
  }

  if (error || !data) {
    return <Alert variant="error">{error || "Booking tidak ditemukan."}</Alert>;
  }

  const { booking, paymentSummary } = data;
  const activeAccounts = (settings?.rekening ?? []).filter((r) => r.aktif);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/booking"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 hover:underline"
        >
          <Icon8 name="arrow-left" className="text-base" /> Kembali ke Booking Saya
        </Link>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Icon8 name="printer" className="text-base" /> Cetak Invoice / Kwitansi
          </Button>
          {booking.rental && (
            <Link href={`/rental/${booking.rental.id}`}>
              <Button size="sm">Lihat Serah Terima &amp; Kondisi</Button>
            </Link>
          )}
        </div>
      </div>

      {/* Header Checkout dengan Logo Resmi + Judul Kustom Admin */}
      <Card className="print-sheet overflow-hidden">
        <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo-sukajalan.png"
              alt="Logo Suka Jalan Indonesia"
              className="h-11 w-auto shrink-0 object-contain"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
                {settings?.judulLaman ?? "Checkout & Alamat Pembayaran Resmi"}
              </p>
              <h1 className="text-xl font-bold text-white">
                {booking.kodeBooking} — {booking.kendaraan.merk}{" "}
                {booking.kendaraan.tipe}
              </h1>
              <p className="text-xs text-zinc-400">
                {settings?.subjudulLaman ??
                  "Selesaikan DP 30% untuk mengunci jadwal dan lunasi sebelum serah terima."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusBadge
              status={booking.statusBooking}
              label={STATUS_BOOKING_LABEL[booking.statusBooking]}
            />
            {booking.rental && (
              <StatusBadge
                status={booking.rental.statusRental}
                label={STATUS_RENTAL_LABEL[booking.rental.statusRental]}
              />
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Ringkasan Unit + Tagihan */}
          <div className="grid gap-4 lg:grid-cols-12">
            {booking.kendaraan.fotoUtama && (
              <div className="overflow-hidden rounded-xl border border-white/15 bg-black/50 lg:col-span-4">
                <img
                  src={booking.kendaraan.fotoUtama}
                  alt={`${booking.kendaraan.merk} ${booking.kendaraan.tipe}`}
                  className="h-full max-h-44 w-full object-cover"
                />
              </div>
            )}

            <div
              className={`grid gap-3 sm:grid-cols-2 ${
                booking.kendaraan.fotoUtama ? "lg:col-span-8" : "lg:col-span-12 sm:grid-cols-4"
              }`}
            >
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-xs text-zinc-400">Periode Sewa ({booking.durasiHari} hari)</p>
                <p className="mt-1 text-xs font-semibold text-white">
                  {formatDateTime(booking.tanggalMulai)}
                </p>
                <p className="text-xs text-zinc-300">
                  s.d. {formatDateTime(booking.tanggalSelesai)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-orange-300">
                  Plat: {booking.kendaraan.nomorPolisi}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-xs text-zinc-400">Total Kesepakatan &amp; DP 30%</p>
                <p className="mt-1 text-base font-extrabold text-white">
                  {formatRupiah(paymentSummary.totalKesepakatan)}
                </p>
                <p className="text-xs font-semibold text-orange-400">
                  DP Wajib (30%): {formatRupiah(paymentSummary.nominalDpWajib)}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-xs text-zinc-400">Terbayar Valid</p>
                <p className="mt-1 text-base font-extrabold text-emerald-300">
                  {formatRupiah(paymentSummary.totalRentalPaidValid)}
                </p>
                <p className="text-xs text-zinc-400">
                  Deposit Referensi: {formatRupiah(booking.nominalDepositWajib)}
                </p>
              </div>
              <div className="rounded-xl border border-orange-400/35 bg-orange-500/15 p-3.5">
                <p className="text-xs text-orange-200">Sisa Pelunasan</p>
                <p
                  className={`mt-1 text-lg font-extrabold ${
                    paymentSummary.isPaidInFull
                      ? "text-emerald-300"
                      : "text-white"
                  }`}
                >
                  {paymentSummary.isPaidInFull
                    ? "LUNAS"
                    : formatRupiah(paymentSummary.sisaPelunasan)}
                </p>
                <p className="text-[11px] text-orange-200/80">
                  Wajib lunas sebelum serah terima unit
                </p>
              </div>
            </div>
          </div>

          {/* Detail Alamat Pembayaran Resmi (Transfer Bank, QRIS, & Alamat Kantor/Pool) */}
          {settings && (
            <div className="rounded-2xl border border-orange-400/30 bg-white/[0.04] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Icon8 name="university" className="text-xl text-orange-400" />
                  Detail Alamat Pembayaran Resmi
                </h2>
                <span className="text-xs text-zinc-300">
                  Jam Layanan:{" "}
                  <strong className="text-orange-300">
                    {settings.jamLayananPembayaran}
                  </strong>
                </span>
              </div>

              <div className="grid gap-5 lg:grid-cols-12">
                {/* Daftar Rekening Tujuan Transfer */}
                <div
                  className={
                    settings.qrisImagePath ? "lg:col-span-8 space-y-3" : "lg:col-span-12 space-y-3"
                  }
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">
                    Rekening Transfer Bank / E-Wallet Resmi
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {activeAccounts.map((rek) => (
                      <div
                        key={rek.id}
                        className="rounded-xl border border-white/15 bg-black/35 p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold uppercase text-orange-400">
                            {rek.bank}
                            {rek.cabang ? ` • ${rek.cabang}` : ""}
                          </p>
                          <p className="font-mono text-base font-extrabold tracking-wide text-white">
                            {rek.nomorRekening}
                          </p>
                          <p className="text-xs text-zinc-300">
                            a.n. <strong className="text-white">{rek.atasNama}</strong>
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopy(rek.id, rek.nomorRekening)}
                          className="no-print w-full"
                        >
                          <Icon8
                            name={copiedId === rek.id ? "check" : "copy"}
                            className="text-sm text-orange-300"
                          />
                          {copiedId === rek.id ? "Nomor Tersalin!" : "Salin Rekening"}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QRIS Opsional (jika diunggah Admin) */}
                {settings.qrisImagePath && (
                  <div className="lg:col-span-4 rounded-xl border border-white/15 bg-black/35 p-4 text-center space-y-2">
                    <p className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange-300">
                      <Icon8 name="qrcode" className="text-base" />
                      Scan QRIS Resmi
                    </p>
                    <div className="mx-auto inline-block rounded-xl bg-white p-2">
                      <img
                        src={settings.qrisImagePath}
                        alt="QRIS Pembayaran CV. Suka Jalan Indonesia"
                        className="h-44 w-44 object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Alamat Pembayaran Tunai / Pool & Instruksi */}
              <div className="grid gap-4 border-t border-white/10 pt-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange-300">
                    <Icon8 name="map-marker" className="text-base" />
                    Alamat Kantor / Pool Pembayaran &amp; Serah Terima
                  </p>
                  <p className="text-sm leading-relaxed text-white">
                    {settings.alamatPembayaranTunai}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-zinc-300 pt-1">
                    <Icon8 name="phone" className="text-sm text-orange-400" />
                    Konfirmasi: <strong className="text-white">{settings.kontakKonfirmasi}</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange-300">
                    <Icon8 name="clipboard-check" className="text-base" />
                    Panduan Pembayaran
                  </p>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-200">
                    {settings.instruksiPembayaran}
                  </p>
                  {settings.catatanTambahan && (
                    <p className="border-t border-white/10 pt-2 text-xs text-orange-200">
                      {settings.catatanTambahan}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form Upload Bukti Bayar */}
        <Card className="no-print lg:col-span-2">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Icon8 name="upload" className="text-xl text-orange-400" />
              Unggah Bukti Pembayaran
            </h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitPayment} className="space-y-4">
              {payErr && <Alert variant="error">{payErr}</Alert>}
              {payMsg && <Alert variant="success">{payMsg}</Alert>}

              <div>
                <Label htmlFor="jenis">Jenis Pembayaran *</Label>
                <Select
                  id="jenis"
                  value={jenisPembayaran}
                  onChange={(e) => {
                    const val = e.target.value;
                    setJenisPembayaran(val);
                    if (val === "DP") setJumlahBayar(String(booking.nominalDpWajib));
                    if (val === "PELUNASAN")
                      setJumlahBayar(String(paymentSummary.sisaPelunasan));
                    if (val === "DEPOSIT")
                      setJumlahBayar(String(booking.nominalDepositWajib));
                  }}
                >
                  <option value="DP">Uang Muka (DP 30%)</option>
                  <option value="PELUNASAN">Pelunasan Rental</option>
                  <option value="DEPOSIT">Deposit Jaminan</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="metode">Metode Pembayaran *</Label>
                <Select
                  id="metode"
                  value={metodePembayaran}
                  onChange={(e) => setMetodePembayaran(e.target.value)}
                >
                  <option value="TRANSFER_BANK">Transfer Bank</option>
                  <option value="TUNAI">Tunai di Kantor/Pool (Pelunasan/Deposit)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="nominal">Nominal Pembayaran (Rp) *</Label>
                <Input
                  id="nominal"
                  type="number"
                  min={1}
                  value={jumlahBayar}
                  onChange={(e) => setJumlahBayar(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="bukti">
                  Bukti Transfer (JPG/PNG/PDF, maks 5 MB) *
                </Label>
                <Input
                  id="bukti"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setBukti(e.target.files?.[0] ?? null)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                <Icon8 name="upload" className="text-lg" />
                {submitting ? "Mengirim..." : "Kirim Bukti Pembayaran"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Riwayat Pembayaran */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <h2 className="text-base font-bold text-white">
              Riwayat Pembayaran ({booking.pembayaran.length})
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {booking.pembayaran.length === 0 ? (
              <p className="text-sm text-zinc-400">
                Belum ada bukti pembayaran yang dikirim.
              </p>
            ) : (
              booking.pembayaran.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-white/15 bg-white/[0.04] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {JENIS_PEMBAYARAN_LABEL[p.jenisPembayaran]} —{" "}
                        <span className="text-orange-400">
                          {formatRupiah(p.jumlahBayar)}
                        </span>
                      </p>
                      <p className="text-xs text-zinc-400">
                        {formatDateTime(p.tanggalPembayaran)} •{" "}
                        {p.metodePembayaran.replace("_", " ")}
                        {p.nomorKwitansi ? ` • Kwitansi: ${p.nomorKwitansi}` : ""}
                      </p>
                    </div>
                    <StatusBadge
                      status={p.statusPembayaran}
                      label={STATUS_PEMBAYARAN_LABEL[p.statusPembayaran]}
                    />
                  </div>

                  {p.alasanPenolakan && (
                    <Alert variant="error">
                      Alasan Penolakan Admin: {p.alasanPenolakan}
                    </Alert>
                  )}

                  {p.buktiPembayaranPath && (
                    <div className="max-w-xs">
                      <SecureFilePreview
                        url={`/api/files/payment/${p.id}`}
                        mimeType={p.buktiMimeType}
                        alt={`Bukti ${p.jenisPembayaran}`}
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
