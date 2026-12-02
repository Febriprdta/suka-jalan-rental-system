import React from "react";
import { cn } from "@/lib/utils";

export { Button, type ButtonProps } from "./button";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl text-white transition-colors duration-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-b border-white/10 px-5 py-4",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardContent({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "glass-input min-h-11 w-full rounded-xl px-3.5 py-2 text-sm placeholder:text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-200 hover:file:bg-orange-500/30 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "glass-input min-h-11 w-full rounded-xl px-3.5 py-2 text-sm disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "glass-input w-full rounded-xl px-3.5 py-2.5 text-sm placeholder:text-zinc-400 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-sm font-medium text-zinc-200", className)}
      {...props}
    />
  );
}

const badgeMap: Record<string, string> = {
  // Positif / tersedia / valid -> crisp emerald glass on dark
  DISETUJUI: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  TERVERIFIKASI: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  TERSEDIA: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  DIKONFIRMASI: "bg-orange-500/25 text-orange-200 border-orange-400/50",
  VALID: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  DITERIMA: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  DIKEMBALIKAN: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  SELESAI: "bg-white/15 text-white border-white/30",
  DITUTUP: "bg-white/10 text-zinc-200 border-white/20",
  BAIK: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  SESUAI: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  // Menunggu / proses -> orange/amber glass
  MENUNGGU: "bg-orange-500/20 text-orange-200 border-orange-400/45",
  MENUNGGU_DP: "bg-orange-500/20 text-orange-200 border-orange-400/45",
  MENUNGGU_VERIFIKASI: "bg-orange-500/20 text-orange-200 border-orange-400/45",
  MENUNGGU_SERAH_TERIMA: "bg-amber-500/20 text-amber-200 border-amber-400/45",
  MENUNGGU_PEMERIKSAAN_KEMBALI: "bg-amber-500/20 text-amber-200 border-amber-400/45",
  PERLU_PERBAIKAN: "bg-orange-600/25 text-orange-200 border-orange-400/60",
  CATATAN: "bg-amber-500/20 text-amber-200 border-amber-400/45",
  BELUM_BAYAR: "bg-amber-500/20 text-amber-200 border-amber-400/45",
  DIAJUKAN: "bg-white/12 text-white border-white/25",
  // Aktif / dipesan -> bright orange / white-accent glass
  DIPESAN: "bg-orange-500/25 text-orange-100 border-orange-400/55",
  DISEWA: "bg-sky-500/20 text-sky-200 border-sky-400/45",
  AKTIF: "bg-sky-500/20 text-sky-200 border-sky-400/45",
  // Ditolak / rusak / perawatan -> rose glass
  DITOLAK: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  DIBATALKAN: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  PERAWATAN: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  RUSAK: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  DIPOTONG: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  ADA_KERUSAKAN: "bg-rose-500/20 text-rose-200 border-rose-400/45",
  TERLAMBAT: "bg-orange-600/25 text-orange-200 border-orange-400/55",
  KERUSAKAN_DAN_TERLAMBAT: "bg-rose-500/20 text-rose-200 border-rose-400/45",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const style =
    badgeMap[status] ?? "bg-white/10 text-zinc-200 border-white/20";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap backdrop-blur-sm",
        style,
        className
      )}
    >
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-white/20 bg-white/[0.08] text-zinc-100",
    success: "border-emerald-400/35 bg-emerald-500/15 text-emerald-100",
    warning: "border-orange-400/40 bg-orange-500/15 text-orange-100",
    error: "border-rose-400/45 bg-rose-500/15 text-rose-100",
  }[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "rounded-xl border px-4 py-3 text-sm backdrop-blur-md",
        styles,
        className
      )}
    >
      {title && <p className="mb-1 font-bold text-white">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
