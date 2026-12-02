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
  Label,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";
import { SecureFilePreview } from "@/components/secure-file-preview";
import {
  JENIS_DOKUMEN_LABEL,
  STATUS_DOKUMEN_LABEL,
  STATUS_VERIFIKASI_LABEL,
} from "@/lib/constants";
import { formatDateOnly, formatDateTime } from "@/lib/format";

interface CustomerDetail {
  id: string;
  kodeCustomer: string;
  namaLengkap: string;
  nik: string | null;
  nomorSim: string | null;
  masaBerlakuSim: string | null;
  nomorHp: string;
  alamat: string | null;
  statusVerifikasi: string;
  catatanVerifikasi: string | null;
  persetujuanDataAt: string | null;
  user: { email: string };
  dokumen: Array<{
    id: string;
    jenisDokumen: string;
    nomorDokumen: string | null;
    originalName: string;
    mimeType: string;
    statusVerifikasi: string;
    catatanAdmin: string | null;
    tanggalUpload: string;
  }>;
  riwayatVerifikasi: Array<{
    id: string;
    hasilVerifikasi: string;
    catatanAdmin: string | null;
    tanggalVerifikasi: string;
    verifiedBy: { namaUser: string };
  }>;
}

export default function AdminVerificationDetailPage() {
  const params = useParams<{ customerId: string }>();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasilVerifikasi, setHasilVerifikasi] = useState("DISETUJUI");
  const [catatanAdmin, setCatatanAdmin] = useState("");
  const [docStatuses, setDocStatuses] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/verifications/${params.customerId}`);
      const json = await res.json();
      if (json.customer) {
        setCustomer(json.customer);
        setHasilVerifikasi(json.customer.statusVerifikasi);
        setCatatanAdmin(json.customer.catatanVerifikasi ?? "");
        const map: Record<string, string> = {};
        for (const d of json.customer.dokumen) {
          map[d.id] = d.statusVerifikasi;
        }
        setDocStatuses(map);
      }
    } finally {
      setLoading(false);
    }
  }, [params.customerId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDecide(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    setSaving(true);
    try {
      const dokumenUpdates = Object.entries(docStatuses).map(
        ([dokumenId, statusVerifikasi]) => ({
          dokumenId,
          statusVerifikasi,
        })
      );
      const res = await fetch(`/api/admin/verifications/${params.customerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hasilVerifikasi,
          catatanAdmin,
          dokumenUpdates,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan keputusan.");
        return;
      }
      setMsg(json.message);
      await load();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-zinc-400">
        Memuat data penyewa...
      </p>
    );
  }
  if (!customer) {
    return <Alert variant="error">Data penyewa tidak ditemukan.</Alert>;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/verifikasi"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 hover:underline"
      >
        <Icon8 name="arrow-left" className="text-base" /> Kembali ke Antrean Verifikasi
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Pemeriksaan Verifikasi: {customer.namaLengkap}
          </h1>
          <p className="text-sm text-zinc-400">
            <span className="font-mono text-orange-400">{customer.kodeCustomer}</span>{" "}
            • {customer.user.email} • {customer.nomorHp}
          </p>
        </div>
        <StatusBadge
          status={customer.statusVerifikasi}
          label={STATUS_VERIFIKASI_LABEL[customer.statusVerifikasi]}
          className="px-3 py-1 text-sm"
        />
      </div>

      <Card>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-zinc-400">NIK</p>
            <p className="font-mono font-semibold text-white">
              {customer.nik || "-"}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Nomor SIM &amp; Masa Berlaku</p>
            <p className="font-semibold text-white">
              {customer.nomorSim || "-"} (s.d.{" "}
              {formatDateOnly(customer.masaBerlakuSim)})
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Persetujuan PDP</p>
            <p className="font-semibold text-emerald-300">
              {customer.persetujuanDataAt
                ? formatDateTime(customer.persetujuanDataAt)
                : "Belum disetujui"}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Alamat</p>
            <p className="text-zinc-200">{customer.alamat || "-"}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-white">
            Berkas Dokumen Identitas ({customer.dokumen.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Pemeriksaan bersifat administratif oleh petugas; sistem tidak melakukan
            verifikasi keaslian otomatis.
          </p>
        </CardHeader>
        <CardContent>
          {customer.dokumen.length === 0 ? (
            <Alert variant="warning">
              Penyewa belum mengunggah dokumen KTP/SIM.
            </Alert>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {customer.dokumen.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-white/15 bg-white/[0.04] p-3 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white">
                      {JENIS_DOKUMEN_LABEL[doc.jenisDokumen] ?? doc.jenisDokumen}
                    </span>
                    <StatusBadge
                      status={doc.statusVerifikasi}
                      label={STATUS_DOKUMEN_LABEL[doc.statusVerifikasi]}
                    />
                  </div>
                  <SecureFilePreview
                    url={`/api/files/document/${doc.id}`}
                    mimeType={doc.mimeType}
                    alt={doc.originalName}
                  />
                  <div>
                    <Label htmlFor={`doc-${doc.id}`} className="text-xs">
                      Status Dokumen Ini
                    </Label>
                    <Select
                      id={`doc-${doc.id}`}
                      value={docStatuses[doc.id] ?? doc.statusVerifikasi}
                      onChange={(e) =>
                        setDocStatuses((prev) => ({
                          ...prev,
                          [doc.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="MENUNGGU">Menunggu</option>
                      <option value="TERVERIFIKASI">Terverifikasi</option>
                      <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
                      <option value="DITOLAK">Ditolak</option>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-white">
            Keputusan Verifikasi Admin
          </h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDecide} className="space-y-4 max-w-2xl">
            {error && <Alert variant="error">{error}</Alert>}
            {msg && <Alert variant="success">{msg}</Alert>}

            <div>
              <Label htmlFor="hasilVerifikasi">Status Verifikasi Penyewa *</Label>
              <Select
                id="hasilVerifikasi"
                value={hasilVerifikasi}
                onChange={(e) => setHasilVerifikasi(e.target.value)}
              >
                <option value="MENUNGGU">Menunggu</option>
                <option value="DISETUJUI">Disetujui</option>
                <option value="PERLU_PERBAIKAN">Perlu Perbaikan</option>
                <option value="DITOLAK">Ditolak</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="catatanAdmin">
                Catatan Pemeriksaan / Alasan Revisi (Wajib jika Perlu Perbaikan atau Ditolak)
              </Label>
              <Textarea
                id="catatanAdmin"
                rows={3}
                value={catatanAdmin}
                onChange={(e) => setCatatanAdmin(e.target.value)}
                placeholder="Contoh: Foto SIM kurang jelas / terpotong, mohon unggah ulang foto yang terbaca jelas."
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan Keputusan..." : "Simpan Keputusan Verifikasi"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {customer.riwayatVerifikasi.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-white">
              Riwayat Keputusan Sebelumnya
            </h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {customer.riwayatVerifikasi.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm"
              >
                <div>
                  <StatusBadge
                    status={r.hasilVerifikasi}
                    label={STATUS_VERIFIKASI_LABEL[r.hasilVerifikasi]}
                  />
                  <span className="ml-2 text-xs text-zinc-300">
                    Petugas: <strong className="text-white">{r.verifiedBy.namaUser}</strong>
                  </span>
                  {r.catatanAdmin && (
                    <p className="mt-1 text-xs text-zinc-200">{r.catatanAdmin}</p>
                  )}
                </div>
                <span className="text-xs text-zinc-400">
                  {formatDateTime(r.tanggalVerifikasi)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
