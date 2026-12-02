"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
import { SecureFilePreview } from "@/components/secure-file-preview";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  JENIS_PEMBAYARAN_LABEL,
  STATUS_PEMBAYARAN_LABEL,
} from "@/lib/constants";
import type {
  PaymentSettingsDTO,
  RekeningTujuan,
} from "@/lib/services/payment-settings";

interface PaymentItem {
  id: string;
  bookingId: string;
  nomorKwitansi: string | null;
  jenisPembayaran: string;
  metodePembayaran: string;
  jumlahBayar: number;
  buktiPembayaranPath: string | null;
  buktiMimeType: string | null;
  statusPembayaran: string;
  alasanPenolakan: string | null;
  tanggalPembayaran: string;
  verifiedAt: string | null;
  verifiedBy: { namaUser: string } | null;
  booking: {
    kodeBooking: string;
    totalKesepakatan: number;
    nominalDpWajib: number;
    customer: { namaLengkap: string };
    kendaraan: { merk: string; tipe: string; nomorPolisi: string };
    rental: { id: string; kodeRental: string } | null;
  };
}

export default function AdminPembayaranPage() {
  const [activeTab, setActiveTab] = useState<"verifikasi" | "kustomisasi">(
    "verifikasi"
  );
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Payment Page & Address Customization state
  const [settings, setSettings] = useState<PaymentSettingsDTO | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [settingsErr, setSettingsErr] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");

  const [judulLaman, setJudulLaman] = useState("");
  const [subjudulLaman, setSubjudulLaman] = useState("");
  const [instruksiPembayaran, setInstruksiPembayaran] = useState("");
  const [catatanTambahan, setCatatanTambahan] = useState("");
  const [kontakKonfirmasi, setKontakKonfirmasi] = useState("");
  const [alamatPembayaranTunai, setAlamatPembayaranTunai] = useState("");
  const [jamLayananPembayaran, setJamLayananPembayaran] = useState("");
  const [rekening, setRekening] = useState<RekeningTujuan[]>([]);

  const load = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      fetch("/api/payments"),
      fetch("/api/admin/payment-settings"),
    ]);
    const [pJson, sJson] = await Promise.all([pRes.json(), sRes.json()]);
    setPayments(pJson.payments ?? []);

    if (sJson.settings) {
      const s: PaymentSettingsDTO = sJson.settings;
      setSettings(s);
      setJudulLaman(s.judulLaman);
      setSubjudulLaman(s.subjudulLaman);
      setInstruksiPembayaran(s.instruksiPembayaran);
      setCatatanTambahan(s.catatanTambahan ?? "");
      setKontakKonfirmasi(s.kontakKonfirmasi);
      setAlamatPembayaranTunai(s.alamatPembayaranTunai);
      setJamLayananPembayaran(s.jamLayananPembayaran);
      setRekening(s.rekening);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleVerify(id: string, statusPembayaran: "VALID" | "DITOLAK") {
    setError("");
    setMsg("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          statusPembayaran,
          alasanPenolakan: reasons[id] ?? "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memverifikasi pembayaran.");
        return;
      }
      setMsg(json.message);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  function addRekeningRow() {
    setRekening((prev) => [
      ...prev,
      {
        id: `rek-${Date.now()}`,
        bank: "",
        nomorRekening: "",
        atasNama: "CV. Suka Jalan Indonesia",
        cabang: "",
        aktif: true,
      },
    ]);
  }

  function updateRekeningRow(
    idx: number,
    patch: Partial<RekeningTujuan>
  ) {
    setRekening((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  }

  function removeRekeningRow(idx: number) {
    setRekening((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsErr("");
    setSettingsMsg("");
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/payment-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judulLaman,
          subjudulLaman,
          instruksiPembayaran,
          catatanTambahan,
          kontakKonfirmasi,
          alamatPembayaranTunai,
          jamLayananPembayaran,
          rekening,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSettingsErr(json.error ?? "Gagal menyimpan pengaturan pembayaran.");
        return;
      }
      setSettings(json.settings);
      setSettingsMsg(json.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleUploadQris(file: File) {
    setSettingsErr("");
    setSettingsMsg("");
    setUploadingQris(true);
    try {
      const fd = new FormData();
      fd.append("qris", file);
      const res = await fetch("/api/admin/payment-settings/qris", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setSettingsErr(json.error ?? "Gagal mengunggah QRIS.");
        return;
      }
      setSettings(json.settings);
      setSettingsMsg(json.message);
    } finally {
      setUploadingQris(false);
    }
  }

  async function handleRemoveQris() {
    setSettingsErr("");
    setSettingsMsg("");
    const res = await fetch("/api/admin/payment-settings/qris", {
      method: "DELETE",
    });
    const json = await res.json();
    if (res.ok) {
      setSettings(json.settings);
      setSettingsMsg(json.message);
    }
  }

  const pendingCount = payments.filter(
    (p) => p.statusPembayaran === "MENUNGGU_VERIFIKASI"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Pembayaran &amp; Kustomisasi Alamat Pembayaran
          </h1>
          <p className="text-sm text-zinc-400">
            Verifikasi bukti transfer manual (DP 30%, Pelunasan, Deposit) serta
            kelola tampilan laman checkout, rekening bank, QRIS, dan alamat kantor
            pembayaran.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex rounded-xl border border-white/15 bg-white/[0.05] p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setActiveTab("verifikasi")}
            className={`btn-tactile inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "verifikasi"
                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-[0_4px_14px_rgba(249,115,22,0.4)]"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            <Icon8 name="credit-card" className="text-base" />
            Verifikasi Pembayaran
            {pendingCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("kustomisasi")}
            className={`btn-tactile inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "kustomisasi"
                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-[0_4px_14px_rgba(249,115,22,0.4)]"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            <Icon8 name="cog" className="text-base" />
            Kustomisasi Laman &amp; Alamat Pembayaran
          </button>
        </div>
      </div>

      {/* TAB 1: VERIFIKASI PEMBAYARAN */}
      {activeTab === "verifikasi" && (
        <div className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}
          {msg && <Alert variant="success">{msg}</Alert>}

          {payments.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-zinc-400">
                Belum ada data pembayaran yang masuk.
              </CardContent>
            </Card>
          ) : (
            payments.map((p) => (
              <Card key={p.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">
                      <span className="font-mono text-orange-400">
                        {p.booking.kodeBooking}
                      </span>{" "}
                      — {p.booking.customer.namaLengkap}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {p.booking.kendaraan.merk} {p.booking.kendaraan.tipe} (
                      {p.booking.kendaraan.nomorPolisi}) • Total Kesepakatan:{" "}
                      {formatRupiah(p.booking.totalKesepakatan)} (DP 30%:{" "}
                      {formatRupiah(p.booking.nominalDpWajib)})
                    </p>
                  </div>
                  <StatusBadge
                    status={p.statusPembayaran}
                    label={STATUS_PEMBAYARAN_LABEL[p.statusPembayaran]}
                  />
                </CardHeader>

                <CardContent className="grid gap-5 md:grid-cols-3">
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-white">
                      {JENIS_PEMBAYARAN_LABEL[p.jenisPembayaran]}
                    </p>
                    <p className="text-lg font-extrabold text-orange-400">
                      {formatRupiah(p.jumlahBayar)}
                    </p>
                    <p className="text-xs text-zinc-400">
                      Metode: {p.metodePembayaran.replace("_", " ")} •{" "}
                      {formatDateTime(p.tanggalPembayaran)}
                    </p>
                    {p.nomorKwitansi && (
                      <p className="font-mono text-xs text-emerald-300">
                        Kwitansi: {p.nomorKwitansi}
                      </p>
                    )}
                    {p.verifiedBy && (
                      <p className="text-xs text-zinc-400">
                        Diperiksa: {p.verifiedBy.namaUser} (
                        {formatDateTime(p.verifiedAt)})
                      </p>
                    )}
                    {p.alasanPenolakan && (
                      <p className="text-xs font-semibold text-rose-300">
                        Alasan ditolak: {p.alasanPenolakan}
                      </p>
                    )}
                    {p.booking.rental && (
                      <div className="pt-2">
                        <Link
                          href={`/admin/rental/${p.booking.rental.id}/serah-terima`}
                        >
                          <Button size="sm" variant="outline">
                            Buka Serah Terima →
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>

                  <div>
                    {p.buktiPembayaranPath ? (
                      <SecureFilePreview
                        url={`/api/files/payment/${p.id}`}
                        mimeType={p.buktiMimeType}
                        alt={`Bukti ${p.jenisPembayaran}`}
                      />
                    ) : (
                      <div className="rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-4 text-xs text-zinc-400">
                        Pembayaran tunai (tanpa lampiran bukti transfer)
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor={`reason-${p.id}`} className="text-xs">
                        Alasan Penolakan (wajib jika ditolak)
                      </Label>
                      <Input
                        id={`reason-${p.id}`}
                        value={reasons[p.id] ?? ""}
                        onChange={(e) =>
                          setReasons((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        placeholder="Contoh: Nominal tidak sesuai / bukti buram"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === p.id}
                        onClick={() => handleVerify(p.id, "VALID")}
                      >
                        Tandai Valid
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyId === p.id}
                        onClick={() => handleVerify(p.id, "DITOLAK")}
                      >
                        Tolak / Tidak Valid
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 2: KUSTOMISASI LAMAN & ALAMAT PEMBAYARAN */}
      {activeTab === "kustomisasi" && (
        <div className="space-y-6">
          {settingsErr && <Alert variant="error">{settingsErr}</Alert>}
          {settingsMsg && <Alert variant="success">{settingsMsg}</Alert>}

          <form onSubmit={handleSaveSettings} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Kustomisasi Teks & Alamat Kantor */}
              <Card className="lg:col-span-7">
                <CardHeader>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <Icon8 name="map-marker" className="text-xl text-orange-400" />
                    Kustomisasi Laman Checkout &amp; Alamat Pembayaran
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Seluruh perubahan langsung tampil pada laman checkout penyewa
                    (`/booking/[id]`).
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="judulLaman">Judul Laman Checkout *</Label>
                      <Input
                        id="judulLaman"
                        value={judulLaman}
                        onChange={(e) => setJudulLaman(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="jamLayanan">Jam Layanan Pembayaran *</Label>
                      <Input
                        id="jamLayanan"
                        value={jamLayananPembayaran}
                        onChange={(e) => setJamLayananPembayaran(e.target.value)}
                        placeholder="Setiap Hari, 07.00 – 22.00 WITA"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="subjudulLaman">Subjudul / Pesan Sambutan *</Label>
                    <Input
                      id="subjudulLaman"
                      value={subjudulLaman}
                      onChange={(e) => setSubjudulLaman(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="alamatTunai">
                      Detail Alamat Pembayaran Kantor / Pool (Tunai &amp; Serah Terima) *
                    </Label>
                    <Textarea
                      id="alamatTunai"
                      rows={3}
                      value={alamatPembayaranTunai}
                      onChange={(e) => setAlamatPembayaranTunai(e.target.value)}
                      placeholder="Jl. Pahlawan No. 18, Samarinda, Kalimantan Timur..."
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="kontakKonfirmasi">
                      Kontak Konfirmasi Pembayaran (WhatsApp / Telepon) *
                    </Label>
                    <Input
                      id="kontakKonfirmasi"
                      value={kontakKonfirmasi}
                      onChange={(e) => setKontakKonfirmasi(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="instruksi">Instruksi Pembayaran (Langkah per Baris) *</Label>
                    <Textarea
                      id="instruksi"
                      rows={4}
                      value={instruksiPembayaran}
                      onChange={(e) => setInstruksiPembayaran(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="catatanTambahan">Catatan Tambahan / Kebijakan</Label>
                    <Textarea
                      id="catatanTambahan"
                      rows={2}
                      value={catatanTambahan}
                      onChange={(e) => setCatatanTambahan(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Unggah QRIS & Live Preview */}
              <div className="space-y-6 lg:col-span-5">
                <Card>
                  <CardHeader>
                    <h2 className="flex items-center gap-2 text-base font-bold text-white">
                      <Icon8 name="qrcode" className="text-xl text-orange-400" />
                      Gambar QRIS Checkout (Opsional)
                    </h2>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {settings?.qrisImagePath ? (
                      <div className="space-y-3 text-center">
                        <div className="mx-auto inline-block rounded-xl bg-white p-2.5">
                          <img
                            src={settings.qrisImagePath}
                            alt="Preview QRIS"
                            className="h-44 w-44 object-contain"
                          />
                        </div>
                        <div className="flex justify-center gap-2">
                          <label className="btn-tactile inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-orange-400/45 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200">
                            <Icon8 name="camera" className="text-sm" />
                            {uploadingQris ? "Mengunggah..." : "Ganti QRIS"}
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadQris(f);
                              }}
                            />
                          </label>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            onClick={handleRemoveQris}
                          >
                            <Icon8 name="trash" className="text-sm" />
                            Hapus QRIS
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-5 text-center space-y-3">
                        <Icon8 name="qrcode" className="text-4xl text-zinc-500" />
                        <p className="text-xs text-zinc-400">
                          Belum ada gambar QRIS. Unggah gambar QRIS (JPG/PNG) agar
                          tampil langsung di laman checkout penyewa.
                        </p>
                        <label className="btn-tactile inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-orange-400/45 bg-orange-500/15 px-4 py-2 text-xs font-semibold text-orange-200 hover:bg-orange-500/25">
                          <Icon8 name="upload" className="text-base" />
                          {uploadingQris ? "Mengunggah..." : "Unggah Gambar QRIS"}
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadQris(f);
                            }}
                          />
                        </label>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Live Preview Kartu Checkout */}
                <Card className="border-orange-400/35 bg-orange-500/[0.08]">
                  <CardHeader>
                    <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">
                      Pratinjau Laman Checkout Penyewa
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src="/images/logo-sukajalan.png"
                        alt="Logo Suka Jalan"
                        className="h-8 w-auto object-contain"
                      />
                      <div>
                        <p className="font-bold text-white">{judulLaman || "-"}</p>
                        <p className="text-zinc-300">{subjudulLaman || "-"}</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-1">
                      <p className="font-semibold text-orange-300">
                        Alamat Pembayaran Kantor/Pool:
                      </p>
                      <p className="text-zinc-200">{alamatPembayaranTunai || "-"}</p>
                      <p className="text-zinc-400">
                        Jam: {jamLayananPembayaran || "-"} • CP: {kontakKonfirmasi || "-"}
                      </p>
                    </div>
                    <p className="text-zinc-300">
                      Rekening Aktif:{" "}
                      <strong className="text-white">
                        {rekening.filter((r) => r.aktif).length} rekening
                      </strong>
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Daftar Rekening / Alamat Transfer Bank */}
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <Icon8 name="university" className="text-xl text-orange-400" />
                    Daftar Rekening Bank / E-Wallet Tujuan Transfer ({rekening.length})
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Tambah, ubah, atau nonaktifkan rekening tujuan pembayaran yang
                    tampil di laman checkout.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={addRekeningRow}
                >
                  <Icon8 name="plus" className="text-base" />
                  Tambah Rekening
                </Button>
              </CardHeader>

              <CardContent className="space-y-3">
                {rekening.map((rek, idx) => (
                  <div
                    key={rek.id}
                    className="grid gap-3 rounded-xl border border-white/15 bg-white/[0.04] p-4 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-2">
                      <Label className="text-xs">Bank / E-Wallet *</Label>
                      <Input
                        value={rek.bank}
                        onChange={(e) =>
                          updateRekeningRow(idx, { bank: e.target.value })
                        }
                        placeholder="Bank BCA"
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Label className="text-xs">Nomor Rekening / Tujuan *</Label>
                      <Input
                        value={rek.nomorRekening}
                        onChange={(e) =>
                          updateRekeningRow(idx, { nomorRekening: e.target.value })
                        }
                        placeholder="8270-xxxx-xxx"
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Label className="text-xs">Atas Nama *</Label>
                      <Input
                        value={rek.atasNama}
                        onChange={(e) =>
                          updateRekeningRow(idx, { atasNama: e.target.value })
                        }
                        placeholder="CV. Suka Jalan Indonesia"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label className="text-xs">Cabang (Opsional)</Label>
                      <Input
                        value={rek.cabang ?? ""}
                        onChange={(e) =>
                          updateRekeningRow(idx, { cabang: e.target.value })
                        }
                        placeholder="KCU Samarinda"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-xs text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rek.aktif}
                          onChange={(e) =>
                            updateRekeningRow(idx, { aktif: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                        />
                        Aktif
                      </label>
                      {rekening.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          onClick={() => removeRekeningRow(idx)}
                          aria-label={`Hapus rekening ${rek.bank}`}
                        >
                          <Icon8 name="trash" className="text-sm" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={savingSettings}>
                <Icon8 name="check-circle" className="text-lg" />
                {savingSettings
                  ? "Menyimpan Kustomisasi..."
                  : "Simpan Kustomisasi Laman & Alamat Pembayaran"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
