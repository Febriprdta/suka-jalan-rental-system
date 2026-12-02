"use client";

import React, { useCallback, useEffect, useState } from "react";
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
import { formatDateOnly, formatRupiah } from "@/lib/format";
import { STATUS_KENDARAAN_LABEL } from "@/lib/constants";

interface Category {
  id: string;
  namaKategori: string;
  defaultDeposit: number;
}

interface Vehicle {
  id: string;
  kategoriId: string;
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
  kategori: Category;
}

interface MaintenanceItem {
  id: string;
  tanggalPerawatan: string;
  jenisPerawatan: string;
  biaya: number;
  keterangan: string | null;
  kendaraan: { merk: string; tipe: string; nomorPolisi: string };
}

export default function AdminArmadaPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [maintenances, setMaintenances] = useState<MaintenanceItem[]>([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);

  const [kategoriId, setKategoriId] = useState("");
  const [merk, setMerk] = useState("");
  const [tipe, setTipe] = useState("");
  const [tahun, setTahun] = useState("2024");
  const [nomorPolisi, setNomorPolisi] = useState("");
  const [warna, setWarna] = useState("");
  const [jumlahKursi, setJumlahKursi] = useState("7");
  const [transmisi, setTransmisi] = useState("OTOMATIS");
  const [bahanBakar, setBahanBakar] = useState("BENSIN");
  const [hargaHarian, setHargaHarian] = useState("450000");
  const [nominalDeposit, setNominalDeposit] = useState("2500000");
  const [keterangan, setKeterangan] = useState("");
  const [newVehiclePhoto, setNewVehiclePhoto] = useState<File | null>(null);

  const [mVehicleId, setMVehicleId] = useState("");
  const [mTanggal, setMTanggal] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [mJenis, setMJenis] = useState("");
  const [mBiaya, setMBiaya] = useState("0");
  const [mKet, setMKet] = useState("");

  const load = useCallback(async () => {
    const [vRes, cRes, mRes] = await Promise.all([
      fetch("/api/vehicles"),
      fetch("/api/categories"),
      fetch("/api/admin/maintenance"),
    ]);
    const [vJson, cJson, mJson] = await Promise.all([
      vRes.json(),
      cRes.json(),
      mRes.json(),
    ]);
    setVehicles(vJson.vehicles ?? []);
    setCategories(cJson.categories ?? []);
    setMaintenances(mJson.maintenances ?? []);
    if (cJson.categories?.[0] && !kategoriId) {
      setKategoriId(cJson.categories[0].id);
    }
    if (vJson.vehicles?.[0] && !mVehicleId) {
      setMVehicleId(vJson.vehicles[0].id);
    }
  }, [kategoriId, mVehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");

    const fd = new FormData();
    fd.append("kategoriId", kategoriId);
    fd.append("merk", merk);
    fd.append("tipe", tipe);
    fd.append("tahun", tahun);
    fd.append("nomorPolisi", nomorPolisi);
    fd.append("warna", warna);
    fd.append("jumlahKursi", jumlahKursi);
    fd.append("transmisi", transmisi);
    fd.append("bahanBakar", bahanBakar);
    fd.append("hargaHarian", hargaHarian);
    if (nominalDeposit) fd.append("nominalDeposit", nominalDeposit);
    if (keterangan) fd.append("keterangan", keterangan);
    if (newVehiclePhoto) fd.append("photo", newVehiclePhoto);

    const res = await fetch("/api/vehicles", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Gagal menambah kendaraan.");
      return;
    }
    setMsg("Unit kendaraan baru & foto storepage berhasil ditambahkan.");
    setMerk("");
    setTipe("");
    setNomorPolisi("");
    setWarna("");
    setKeterangan("");
    setNewVehiclePhoto(null);
    await load();
  }

  async function handleUploadStorepagePhoto(vehicleId: string, file: File) {
    setError("");
    setMsg("");
    setUploadingPhotoId(vehicleId);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await fetch(`/api/admin/vehicles/${vehicleId}/photo`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal mengunggah foto storepage.");
        return;
      }
      setMsg(json.message);
      await load();
    } finally {
      setUploadingPhotoId(null);
    }
  }

  async function handleStatusChange(id: string, statusKendaraan: string) {
    setError("");
    setMsg("");
    const res = await fetch(`/api/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusKendaraan }),
    });
    if (res.ok) {
      setMsg("Status kendaraan diperbarui.");
      await load();
    }
  }

  async function handleAddMaintenance(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = await fetch("/api/admin/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kendaraanId: mVehicleId,
        tanggalPerawatan: mTanggal,
        jenisPerawatan: mJenis,
        biaya: Number(mBiaya),
        keterangan: mKet,
        setStatusPerawatan: true,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Gagal mencatat perawatan.");
      return;
    }
    setMsg("Perawatan dicatat & status kendaraan diubah ke PERAWATAN.");
    setMJenis("");
    setMBiaya("0");
    setMKet("");
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Pengelolaan Armada, Foto Storepage &amp; Perawatan
        </h1>
        <p className="text-sm text-zinc-400">
          Unggah foto unit untuk tampilan storepage beranda &amp; katalog, perbarui
          tarif harian, deposit, status operasional, serta catatan perawatan (ISO 25010 A-14).
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {msg && <Alert variant="success">{msg}</Alert>}

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Icon8 name="image" className="text-xl text-orange-400" />
            Daftar Unit Armada &amp; Foto Storepage ({vehicles.length})
          </h2>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.05] text-xs uppercase text-zinc-300">
              <tr>
                <th className="px-4 py-3">Foto Storepage</th>
                <th className="px-4 py-3">Unit &amp; Plat</th>
                <th className="px-4 py-3">Tarif / Deposit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Ubah Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-white/[0.04]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black/50">
                        {v.fotoUtama ? (
                          <img
                            src={v.fotoUtama}
                            alt={`${v.merk} ${v.tipe}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-500">
                            <Icon8 name="car" className="text-2xl" />
                          </div>
                        )}
                      </div>
                      <label className="btn-tactile inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25">
                        <Icon8 name="camera" className="text-sm text-orange-300" />
                        {uploadingPhotoId === v.id
                          ? "Mengunggah..."
                          : v.fotoUtama
                          ? "Ganti Foto"
                          : "Tambah Foto"}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                          className="sr-only"
                          disabled={uploadingPhotoId === v.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleUploadStorepagePhoto(v.id, file);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">
                      {v.merk} {v.tipe} ({v.tahun})
                    </p>
                    <p className="text-xs text-zinc-400">
                      <span className="font-mono text-zinc-200">{v.nomorPolisi}</span>{" "}
                      • {v.kategori.namaKategori} • {v.warna}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-orange-400">
                      {formatRupiah(v.hargaHarian)} / hari
                    </p>
                    <p className="text-zinc-400">
                      Deposit:{" "}
                      {formatRupiah(v.nominalDeposit ?? v.kategori.defaultDeposit)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={v.statusKendaraan}
                      label={STATUS_KENDARAAN_LABEL[v.statusKendaraan]}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      aria-label={`Ubah status ${v.nomorPolisi}`}
                      value={v.statusKendaraan}
                      onChange={(e) => handleStatusChange(v.id, e.target.value)}
                      className="min-h-9 py-1 text-xs max-w-[155px]"
                    >
                      <option value="TERSEDIA">Tersedia</option>
                      <option value="DIPESAN">Dipesan</option>
                      <option value="DISEWA">Disewa</option>
                      <option value="PERAWATAN">Perawatan</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
              <Icon8 name="plus" className="text-xl text-orange-400" />
              Tambah Unit Kendaraan &amp; Foto Storepage
            </h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddVehicle} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="kat">Kategori *</Label>
                  <Select
                    id="kat"
                    value={kategoriId}
                    onChange={(e) => setKategoriId(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.namaKategori}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="nopol">Nomor Polisi *</Label>
                  <Input
                    id="nopol"
                    value={nomorPolisi}
                    onChange={(e) => setNomorPolisi(e.target.value)}
                    placeholder="KT 1234 SJ"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="merk">Merk *</Label>
                  <Input
                    id="merk"
                    value={merk}
                    onChange={(e) => setMerk(e.target.value)}
                    placeholder="Toyota"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="tipe">Tipe / Model *</Label>
                  <Input
                    id="tipe"
                    value={tipe}
                    onChange={(e) => setTipe(e.target.value)}
                    placeholder="Avanza 1.5 G"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="tahun">Tahun *</Label>
                  <Input
                    id="tahun"
                    type="number"
                    value={tahun}
                    onChange={(e) => setTahun(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="warna">Warna *</Label>
                  <Input
                    id="warna"
                    value={warna}
                    onChange={(e) => setWarna(e.target.value)}
                    placeholder="Putih"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="kursi">Kursi *</Label>
                  <Input
                    id="kursi"
                    type="number"
                    value={jumlahKursi}
                    onChange={(e) => setJumlahKursi(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="transmisi">Transmisi</Label>
                  <Select
                    id="transmisi"
                    value={transmisi}
                    onChange={(e) => setTransmisi(e.target.value)}
                  >
                    <option value="OTOMATIS">Otomatis</option>
                    <option value="MANUAL">Manual</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="bbm">Bahan Bakar</Label>
                  <Select
                    id="bbm"
                    value={bahanBakar}
                    onChange={(e) => setBahanBakar(e.target.value)}
                  >
                    <option value="BENSIN">Bensin</option>
                    <option value="DIESEL">Diesel</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="LISTRIK">Listrik</option>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="harga">Harga Harian (Rp) *</Label>
                  <Input
                    id="harga"
                    type="number"
                    value={hargaHarian}
                    onChange={(e) => setHargaHarian(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="deposit">Deposit Unit (Rp)</Label>
                  <Input
                    id="deposit"
                    type="number"
                    value={nominalDeposit}
                    onChange={(e) => setNominalDeposit(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="fotoUnit">
                  Foto Unit untuk Storepage (JPG/PNG, maks 5 MB)
                </Label>
                <Input
                  id="fotoUnit"
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => setNewVehiclePhoto(e.target.files?.[0] ?? null)}
                />
              </div>

              <div>
                <Label htmlFor="ket">Keterangan</Label>
                <Textarea
                  id="ket"
                  rows={2}
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full">
                Simpan Unit Armada
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-1.5 text-base font-bold text-white">
              <Icon8 name="wrench" className="text-xl text-orange-400" />
              Catat Perawatan / Maintenance Armada
            </h2>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleAddMaintenance} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="mv">Unit Kendaraan *</Label>
                  <Select
                    id="mv"
                    value={mVehicleId}
                    onChange={(e) => setMVehicleId(e.target.value)}
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.nomorPolisi} — {v.merk} {v.tipe}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="mtgl">Tanggal Perawatan *</Label>
                  <Input
                    id="mtgl"
                    type="date"
                    value={mTanggal}
                    onChange={(e) => setMTanggal(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="mjenis">Jenis Perawatan *</Label>
                  <Input
                    id="mjenis"
                    value={mJenis}
                    onChange={(e) => setMJenis(e.target.value)}
                    placeholder="Ganti oli / Servis berkala"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="mbiaya">Estimasi Biaya (Rp)</Label>
                  <Input
                    id="mbiaya"
                    type="number"
                    value={mBiaya}
                    onChange={(e) => setMBiaya(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="mket">Catatan Perawatan</Label>
                <Input
                  id="mket"
                  value={mKet}
                  onChange={(e) => setMKet(e.target.value)}
                />
              </div>

              <Button type="submit" variant="secondary" className="w-full">
                Catat Perawatan &amp; Tandai Unit Perawatan
              </Button>
            </form>

            <div className="border-t border-white/10 pt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase text-zinc-400">
                Riwayat Perawatan Terbaru
              </h3>
              {maintenances.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Belum ada catatan perawatan.
                </p>
              ) : (
                maintenances.slice(0, 5).map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs"
                  >
                    <p className="font-semibold text-white">
                      {m.kendaraan.nomorPolisi} — {m.jenisPerawatan}
                    </p>
                    <p className="text-zinc-400">
                      {formatDateOnly(m.tanggalPerawatan)} •{" "}
                      <span className="text-orange-300">
                        {formatRupiah(m.biaya)}
                      </span>
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
