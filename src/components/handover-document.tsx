"use client";

import React from "react";
import { Button, Card, StatusBadge } from "./ui/primitives";
import { Icon8 } from "./ui/icon8";
import { formatDateTime, formatRupiah } from "@/lib/format";
import {
  CHECKLIST_BAGIAN_KENDARAAN,
  DAFTAR_PERLENGKAPAN,
} from "@/lib/constants";

interface HandoverDocProps {
  rental: {
    id: string;
    kodeRental: string;
    hargaRental: number;
    nominalDeposit: number;
    statusDeposit: string;
    booking: {
      kodeBooking: string;
      tanggalMulai: string | Date;
      tanggalSelesai: string | Date;
      durasiHari: number;
      customer: {
        kodeCustomer: string;
        namaLengkap: string;
        nomorHp: string;
        alamat: string | null;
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
      tanggalSerah: string | Date;
      lokasiSerah: string;
      odometerAwal: number;
      bbmAwal: string;
      perlengkapanJson: unknown;
      catatanAwal: string | null;
      persetujuanPenyewaAt: string | Date | null;
      persetujuanPetugasAt: string | Date | null;
      tandaTanganPenyewaPath: string | null;
      tandaTanganPetugasPath: string | null;
      petugas: { namaUser: string };
    };
  };
  kondisiAwal: Array<{
    id: string;
    bagianKendaraan: string;
    kondisi: string;
    catatan: string | null;
  }>;
  fotoAwal: Array<{
    id: string;
    jenisFoto: string;
    mimeType: string;
    tanggalUpload: string | Date;
    keterangan: string | null;
  }>;
}

export function HandoverDocument({
  rental,
  kondisiAwal,
  fotoAwal,
}: HandoverDocProps) {
  const { serahTerima, booking } = rental;
  const perlengkapan =
    (serahTerima.perlengkapanJson as Record<string, boolean> | null) ?? {};

  const labelBagian = new Map<string, string>(
    CHECKLIST_BAGIAN_KENDARAAN.map((i) => [i.key, i.label])
  );

  return (
    <Card className="print-sheet overflow-hidden">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-orange-500/15 px-5 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-orange-200">
          <Icon8 name="shield-check" className="text-xl text-orange-400" />
          Berita Acara Serah Terima Digital (Terkunci &amp; Tidak Dapat Diubah)
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => window.print()}
        >
          <Icon8 name="printer" className="text-base" />
          Cetak / Simpan PDF
        </Button>
      </div>

      <div className="space-y-6 p-6">
        {/* Kop */}
        <div className="flex flex-col justify-between gap-3 border-b border-white/20 pb-4 sm:flex-row sm:items-end">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/logo-sukajalan.png"
              alt="Logo Suka Jalan Indonesia"
              className="h-11 w-auto shrink-0 object-contain"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
                CV. Suka Jalan Indonesia — Suka Jalan Travel Kaltim
              </p>
              <h2 className="text-xl font-bold text-white">
                BERITA ACARA SERAH TERIMA KENDARAAN LEPAS KUNCI
              </h2>
            </div>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-mono font-semibold text-white">
              {serahTerima.nomorBeritaAcara}
            </p>
            <p className="text-xs text-zinc-400">
              Rental: {rental.kodeRental} • Booking: {booking.kodeBooking}
            </p>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">
              Data Penyewa
            </p>
            <p className="font-semibold text-white">
              {booking.customer.namaLengkap}
            </p>
            <p className="text-zinc-300">
              Kode: {booking.customer.kodeCustomer} • HP: {booking.customer.nomorHp}
            </p>
            <p className="text-zinc-400">
              Alamat: {booking.customer.alamat ?? "-"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">
              Data Unit &amp; Waktu Serah Terima
            </p>
            <p className="font-semibold text-white">
              {booking.kendaraan.merk} {booking.kendaraan.tipe} (
              {booking.kendaraan.tahun}) — {booking.kendaraan.nomorPolisi}
            </p>
            <p className="text-zinc-300">
              Periode: {formatDateTime(booking.tanggalMulai)} s.d.{" "}
              {formatDateTime(booking.tanggalSelesai)} ({booking.durasiHari} hari)
            </p>
            <p className="text-zinc-400">
              Diserahkan: {formatDateTime(serahTerima.tanggalSerah)} di{" "}
              {serahTerima.lokasiSerah}
            </p>
          </div>
        </div>

        {/* Metrik Awal */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
            <p className="text-xs text-zinc-400">Odometer Awal</p>
            <p className="text-base font-bold text-white">
              {serahTerima.odometerAwal.toLocaleString("id-ID")} km
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
            <p className="text-xs text-zinc-400">Level BBM Awal</p>
            <p className="text-base font-bold text-white">
              {serahTerima.bbmAwal}
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
            <p className="text-xs text-zinc-400">Biaya Rental (Lunas)</p>
            <p className="text-base font-bold text-orange-400">
              {formatRupiah(rental.hargaRental)}
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.04] p-3 border border-white/10">
            <p className="text-xs text-zinc-400">Deposit Jaminan</p>
            <p className="text-base font-bold text-white">
              {formatRupiah(rental.nominalDeposit)}
            </p>
          </div>
        </div>

        {/* Checklist Kondisi Awal */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">
            Checklist Kondisi Awal Kendaraan
          </h3>
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.06] text-xs uppercase text-zinc-300">
                <tr>
                  <th className="px-4 py-2.5">Bagian Kendaraan</th>
                  <th className="px-4 py-2.5">Kondisi</th>
                  <th className="px-4 py-2.5">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {kondisiAwal.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2 font-medium text-white">
                      {labelBagian.get(item.bagianKendaraan) ??
                        item.bagianKendaraan}
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge status={item.kondisi} />
                    </td>
                    <td className="px-4 py-2 text-zinc-300">
                      {item.catatan || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Perlengkapan */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">
            Daftar Perlengkapan Kendaraan
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {DAFTAR_PERLENGKAPAN.map((item) => {
              const present = Boolean(perlengkapan[item.key]);
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"
                >
                  <span className="text-xs text-zinc-200">{item.label}</span>
                  <span
                    className={
                      present
                        ? "text-xs font-bold text-emerald-300"
                        : "text-xs font-semibold text-rose-300"
                    }
                  >
                    {present ? "Ada" : "Tidak"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {serahTerima.catatanAwal && (
          <div className="rounded-xl border border-orange-400/35 bg-orange-500/15 p-3 text-sm text-orange-100">
            <span className="font-semibold text-white">Catatan Serah Terima: </span>
            {serahTerima.catatanAwal}
          </div>
        )}

        {/* Foto Awal */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-white">
            Dokumentasi Foto Kondisi Awal ({fotoAwal.length} foto)
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {fotoAwal.map((foto) => (
              <div
                key={foto.id}
                className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.04]"
              >
                <img
                  src={`/api/files/inspection/${foto.id}`}
                  alt={`Foto awal ${foto.jenisFoto}`}
                  className="h-32 w-full object-cover"
                />
                <div className="p-2 text-[11px] text-zinc-400">
                  <p className="font-semibold text-white">{foto.jenisFoto}</p>
                  <p>{formatDateTime(foto.tanggalUpload)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* E-Signature Block */}
        <div className="grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-2">
          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4 text-center">
            <p className="text-xs font-semibold uppercase text-orange-300">
              Pihak Penyewa
            </p>
            {serahTerima.tandaTanganPenyewaPath ? (
              <div className="mx-auto my-2 inline-block rounded-lg bg-white p-2">
                <img
                  src={`/api/files/signature/handover-renter__${rental.id}`}
                  alt="Tanda tangan elektronik penyewa"
                  className="h-24 object-contain"
                />
              </div>
            ) : (
              <div className="my-6 text-xs text-zinc-400">
                (Persetujuan akun terverifikasi)
              </div>
            )}
            <p className="text-sm font-semibold text-white">
              {booking.customer.namaLengkap}
            </p>
            <p className="text-xs text-zinc-400">
              Disetujui: {formatDateTime(serahTerima.persetujuanPenyewaAt)}
            </p>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4 text-center">
            <p className="text-xs font-semibold uppercase text-orange-300">
              Petugas CV. Suka Jalan Indonesia
            </p>
            {serahTerima.tandaTanganPetugasPath ? (
              <div className="mx-auto my-2 inline-block rounded-lg bg-white p-2">
                <img
                  src={`/api/files/signature/handover-officer__${rental.id}`}
                  alt="Tanda tangan elektronik petugas"
                  className="h-24 object-contain"
                />
              </div>
            ) : (
              <div className="my-6 text-xs text-zinc-400">
                (Persetujuan petugas terverifikasi)
              </div>
            )}
            <p className="text-sm font-semibold text-white">
              {serahTerima.petugas.namaUser}
            </p>
            <p className="text-xs text-zinc-400">
              Disetujui: {formatDateTime(serahTerima.persetujuanPetugasAt)}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
