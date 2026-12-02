"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import { SecureFilePreview } from "@/components/secure-file-preview";
import {
  JENIS_DOKUMEN_LABEL,
  STATUS_DOKUMEN_LABEL,
  STATUS_VERIFIKASI_LABEL,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

interface ProfileData {
  customer: {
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
  } | null;
}

export default function ProfilPage() {
  const router = useRouter();
  const [data, setData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [docMsg, setDocMsg] = useState("");
  const [docErr, setDocErr] = useState("");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [namaLengkap, setNamaLengkap] = useState("");
  const [nik, setNik] = useState("");
  const [nomorSim, setNomorSim] = useState("");
  const [masaBerlakuSim, setMasaBerlakuSim] = useState("");
  const [nomorHp, setNomorHp] = useState("");
  const [alamat, setAlamat] = useState("");
  const [persetujuanData, setPersetujuanData] = useState(true);

  const [jenisDokumen, setJenisDokumen] = useState("KTP");
  const [nomorDokumen, setNomorDokumen] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/profile");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json: ProfileData = await res.json();
      setData(json);
      if (json.customer) {
        setNamaLengkap(json.customer.namaLengkap ?? "");
        setNik(json.customer.nik ?? "");
        setNomorSim(json.customer.nomorSim ?? "");
        setMasaBerlakuSim(
          json.customer.masaBerlakuSim
            ? json.customer.masaBerlakuSim.slice(0, 10)
            : ""
        );
        setNomorHp(json.customer.nomorHp ?? "");
        setAlamat(json.customer.alamat ?? "");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaLengkap,
          nik,
          nomorSim,
          masaBerlakuSim,
          nomorHp,
          alamat,
          persetujuanData,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileErr(json.error ?? "Gagal menyimpan profil.");
        return;
      }
      setProfileMsg(json.message);
      await loadProfile();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUploadDoc(e: React.FormEvent) {
    e.preventDefault();
    setDocMsg("");
    setDocErr("");

    if (!selectedFile) {
      setDocErr("Silakan pilih berkas JPG, PNG, atau PDF terlebih dahulu.");
      return;
    }

    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("jenisDokumen", jenisDokumen);
      if (nomorDokumen.trim()) fd.append("nomorDokumen", nomorDokumen.trim());
      fd.append("file", selectedFile);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setDocErr(json.error ?? "Gagal mengunggah dokumen.");
        return;
      }
      setDocMsg(json.message);
      setNomorDokumen("");
      setSelectedFile(null);
      await loadProfile();
    } finally {
      setUploadingDoc(false);
    }
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-sm text-zinc-400">Memuat profil...</p>
    );
  }

  const customer = data?.customer;
  if (!customer) {
    return (
      <Alert variant="info">
        Akun Anda adalah akun Admin/Owner. Gunakan menu Dashboard Admin untuk
        memeriksa dokumen penyewa.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Profil &amp; Verifikasi Dokumen Penyewa
          </h1>
          <p className="text-sm text-zinc-400">
            Kode Pelanggan:{" "}
            <strong className="font-mono text-orange-400">
              {customer.kodeCustomer}
            </strong>
          </p>
        </div>
        <StatusBadge
          status={customer.statusVerifikasi}
          label={STATUS_VERIFIKASI_LABEL[customer.statusVerifikasi]}
          className="px-3 py-1 text-sm"
        />
      </div>

      {customer.statusVerifikasi === "PERLU_PERBAIKAN" && (
        <Alert variant="warning" title="Perlu Perbaikan Dokumen">
          <p className="font-medium">
            Catatan Admin:{" "}
            {customer.catatanVerifikasi || "Mohon periksa kembali dokumen Anda."}
          </p>
          <p className="mt-1 text-xs text-orange-200/90">
            Unggah ulang dokumen dengan jenis yang sama di formulir bawah; status
            akan otomatis kembali menjadi <strong>Menunggu Verifikasi</strong>.
          </p>
        </Alert>
      )}

      {customer.statusVerifikasi === "DITOLAK" && (
        <Alert variant="error" title="Verifikasi Ditolak">
          Catatan Admin:{" "}
          {customer.catatanVerifikasi || "Dokumen tidak memenuhi persyaratan."}
        </Alert>
      )}

      {customer.statusVerifikasi === "DISETUJUI" && (
        <Alert variant="success" title="Akun Terverifikasi">
          Dokumen identitas Anda telah disetujui secara administratif oleh petugas.
          {customer.catatanVerifikasi && ` Catatan: ${customer.catatanVerifikasi}`}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Icon8 name="user-circle" className="text-xl text-orange-400" />
              Data Identitas Penyewa
            </h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4" noValidate>
              {profileErr && <Alert variant="error">{profileErr}</Alert>}
              {profileMsg && <Alert variant="success">{profileMsg}</Alert>}

              <div>
                <Label htmlFor="nama">Nama Lengkap *</Label>
                <Input
                  id="nama"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="nik">NIK (16 Digit) *</Label>
                  <Input
                    id="nik"
                    maxLength={16}
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="6472xxxxxxxxxxxx"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="hp">Nomor HP / WhatsApp *</Label>
                  <Input
                    id="hp"
                    value={nomorHp}
                    onChange={(e) => setNomorHp(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="sim">Nomor SIM A *</Label>
                  <Input
                    id="sim"
                    value={nomorSim}
                    onChange={(e) => setNomorSim(e.target.value)}
                    placeholder="Nomor SIM aktif"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="simExp">Masa Berlaku SIM *</Label>
                  <Input
                    id="simExp"
                    type="date"
                    value={masaBerlakuSim}
                    onChange={(e) => setMasaBerlakuSim(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="alamat">Alamat Domisili *</Label>
                <Textarea
                  id="alamat"
                  rows={3}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Alamat lengkap sesuai domisili/KTP"
                  required
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={persetujuanData}
                  onChange={(e) => setPersetujuanData(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                />
                <span>
                  Saya menyatakan data yang diisi benar dan menyetujui pemrosesan
                  data pribadi oleh CV. Suka Jalan Indonesia untuk verifikasi rental.
                </span>
              </label>

              <Button type="submit" disabled={savingProfile} className="w-full">
                {savingProfile ? "Menyimpan..." : "Simpan Data Profil"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Icon8 name="upload" className="text-xl text-orange-400" />
              Unggah / Perbarui Dokumen Identitas
            </h2>
            <p className="text-xs text-zinc-400">
              Wajib mengunggah KTP dan SIM (format JPG, PNG, atau PDF; maks 5 MB).
              Berkas disimpan di penyimpanan privat terproteksi.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleUploadDoc} className="space-y-4">
              {docErr && <Alert variant="error">{docErr}</Alert>}
              {docMsg && <Alert variant="success">{docMsg}</Alert>}

              <div>
                <Label htmlFor="jenisDokumen">Jenis Dokumen *</Label>
                <Select
                  id="jenisDokumen"
                  value={jenisDokumen}
                  onChange={(e) => setJenisDokumen(e.target.value)}
                >
                  {Object.entries(JENIS_DOKUMEN_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="nomorDokumen">Nomor Dokumen (Opsional)</Label>
                <Input
                  id="nomorDokumen"
                  value={nomorDokumen}
                  onChange={(e) => setNomorDokumen(e.target.value)}
                  placeholder="Contoh: Nomor KTP atau SIM"
                />
              </div>

              <div>
                <Label htmlFor="fileDokumen">
                  Pilih Berkas (JPG/PNG/PDF, maks 5 MB) *
                </Label>
                <Input
                  id="fileDokumen"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <Button type="submit" disabled={uploadingDoc} className="w-full">
                <Icon8 name="upload" className="text-lg" />
                {uploadingDoc ? "Mengunggah..." : "Unggah Dokumen Privat"}
              </Button>
            </form>

            <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3 text-xs text-zinc-300 flex items-start gap-2.5">
              <Icon8
                name="shield-alert"
                className="text-lg shrink-0 text-orange-400 mt-0.5"
              />
              <span>
                Berkas identitas Anda tidak dapat diakses publik secara langsung
                dan hanya dapat dilihat oleh Anda serta petugas Admin/Owner yang berwenang.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-white">
            Dokumen Tersimpan ({customer.dokumen.length})
          </h2>
        </CardHeader>
        <CardContent>
          {customer.dokumen.length === 0 ? (
            <p className="text-sm text-zinc-400">
              Belum ada dokumen yang diunggah. Silakan unggah KTP dan SIM terlebih dahulu.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {customer.dokumen.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-white/15 bg-white/[0.04] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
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
                  <div className="text-xs text-zinc-400 space-y-0.5">
                    <p className="truncate text-zinc-200">{doc.originalName}</p>
                    <p>Diunggah: {formatDateTime(doc.tanggalUpload)}</p>
                    {doc.catatanAdmin && (
                      <p className="font-medium text-orange-300">
                        Catatan: {doc.catatanAdmin}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {customer.riwayatVerifikasi.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-white">
              Riwayat Pemeriksaan Verifikasi
            </h2>
          </CardHeader>
          <CardContent className="space-y-2">
            {customer.riwayatVerifikasi.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={r.hasilVerifikasi}
                      label={STATUS_VERIFIKASI_LABEL[r.hasilVerifikasi]}
                    />
                    <span className="text-xs text-zinc-400">
                      oleh {r.verifiedBy.namaUser}
                    </span>
                  </div>
                  {r.catatanAdmin && (
                    <p className="text-xs text-zinc-200">{r.catatanAdmin}</p>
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
