"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  Label,
} from "@/components/ui/primitives";
import { Icon8 } from "@/components/ui/icon8";

export default function RegisterPage() {
  const router = useRouter();
  const [namaLengkap, setNamaLengkap] = useState("");
  const [email, setEmail] = useState("");
  const [nomorHp, setNomorHp] = useState("");
  const [password, setPassword] = useState("");
  const [persetujuanData, setPersetujuanData] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!namaLengkap.trim() || !email.trim() || !nomorHp.trim() || !password) {
      setError(
        "Seluruh kolom wajib (nama, email, nomor HP, kata sandi) harus diisi."
      );
      return;
    }
    if (!persetujuanData) {
      setError("Anda wajib menyetujui pemberitahuan pemrosesan data pribadi.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaLengkap,
          email,
          nomorHp,
          password,
          persetujuanData,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registrasi gagal.");
        return;
      }
      router.push("/profil");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg space-y-5">
        <div className="text-center">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <img
              src="/images/logo-sukajalan.png"
              alt="Logo Suka Jalan Indonesia"
              className="h-12 w-auto object-contain"
            />
          </Link>
          <p className="mt-2 text-sm text-zinc-400">
            Registrasi Akun Penyewa Rental Lepas Kunci
          </p>
        </div>

        <Card>
          <CardHeader>
            <h1 className="flex items-center gap-2 text-lg font-bold text-white">
              <Icon8 name="user-check" className="text-xl text-orange-400" />
              Buat Akun Penyewa
            </h1>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && <Alert variant="error">{error}</Alert>}

              <div>
                <Label htmlFor="namaLengkap">Nama Lengkap (sesuai KTP) *</Label>
                <Input
                  id="namaLengkap"
                  autoComplete="name"
                  required
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                />
              </div>

              <div>
                <Label htmlFor="email">Email Aktif *</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                />
              </div>

              <div>
                <Label htmlFor="nomorHp">Nomor HP / WhatsApp *</Label>
                <Input
                  id="nomorHp"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={nomorHp}
                  onChange={(e) => setNomorHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                />
              </div>

              <div>
                <Label htmlFor="password">Kata Sandi (minimal 8 karakter) *</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                />
              </div>

              <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3.5 text-xs text-zinc-300">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={persetujuanData}
                    onChange={(e) => setPersetujuanData(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/10 accent-orange-500"
                  />
                  <span>
                    <strong className="text-white">
                      Pernyataan Pelindungan Data Pribadi (UU No. 27/2022):
                    </strong>{" "}
                    Saya menyetujui pengumpulan dan pemrosesan data identitas
                    (termasuk KTP &amp; SIM) oleh CV. Suka Jalan Indonesia semata-mata
                    untuk keperluan verifikasi penyewa, administrasi booking, dan
                    berita acara serah terima rental lepas kunci.
                  </span>
                </label>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Mendaftarkan..." : "Daftar & Lengkapi Dokumen"}
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-zinc-400">
              Sudah memiliki akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-orange-400 hover:text-orange-300 hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
