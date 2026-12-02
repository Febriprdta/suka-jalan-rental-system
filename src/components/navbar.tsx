"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RoleName } from "@prisma/client";
import { Button } from "./ui/primitives";
import { Icon8, type Icon8Name } from "./ui/icon8";

interface NavbarProps {
  user: {
    namaUser: string;
    email: string;
    role: RoleName;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const isAdmin = user?.role === RoleName.ADMIN_OWNER;

  const navItems: Array<{ href: string; label: string; icon: Icon8Name }> = isAdmin
    ? [
        { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
        { href: "/admin/verifikasi", label: "Verifikasi", icon: "user-check" },
        { href: "/admin/armada", label: "Armada", icon: "car" },
        { href: "/admin/booking", label: "Booking & Rental", icon: "clipboard-check" },
        { href: "/admin/pembayaran", label: "Pembayaran", icon: "credit-card" },
        { href: "/admin/histori", label: "Histori", icon: "history" },
        { href: "/admin/laporan", label: "Laporan", icon: "report" },
        { href: "/admin/audit-log", label: "Audit Log", icon: "shield-check" },
      ]
    : [
        { href: "/#layanan", label: "Layanan", icon: "bolt" },
        { href: "/kendaraan", label: "Armada & Jadwal", icon: "car" },
        { href: "/#tentang", label: "Tentang Kami", icon: "building" },
        { href: "/#faq", label: "FAQ", icon: "question" },
        { href: "/#kontak", label: "Kontak", icon: "phone" },
        ...(user
          ? [
              { href: "/profil", label: "Profil & Dokumen", icon: "user-circle" as Icon8Name },
              { href: "/booking", label: "Booking Saya", icon: "clipboard-check" as Icon8Name },
            ]
          : []),
      ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="no-print glass-header sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          href={isAdmin ? "/admin/dashboard" : "/"}
          className="group flex items-center gap-2.5 shrink-0"
        >
          <img
            src="/images/logo-sukajalan.png"
            alt="Logo Suka Jalan Indonesia"
            className="h-8 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
          />
          <span className="hidden border-l border-white/15 pl-2.5 text-[11px] font-medium text-zinc-400 whitespace-nowrap sm:inline">
            {isAdmin ? "Panel Admin" : "Rental Lepas Kunci"}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden min-w-0 items-center gap-0.5 lg:flex"
        >
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-medium transition-all duration-200 ${
                  active
                    ? "bg-orange-500/20 text-orange-300 border border-orange-400/40 shadow-[0_0_16px_rgba(249,115,22,0.2)]"
                    : "text-zinc-300 border border-transparent hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon8 name={item.icon} className="text-sm" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Controls */}
        <div className="hidden items-center gap-2 lg:flex shrink-0">
          {user ? (
            <>
              <div className="hidden max-w-[150px] text-right leading-tight 2xl:block">
                <p className="truncate text-xs font-semibold text-white">
                  {user.namaUser}
                </p>
                <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <Icon8 name="logout" className="text-base" />
                Keluar
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="outline" size="sm">
                  Masuk
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Daftar Penyewa</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-tactile inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white lg:hidden"
          aria-label="Buka menu navigasi"
          aria-expanded={open}
        >
          <Icon8 name={open ? "close" : "menu"} className="text-xl" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-white/10 bg-[#0d0f18]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-orange-500/20 text-orange-300 border border-orange-400/40"
                      : "text-zinc-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon8 name={item.icon} className="text-lg" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-white/10 pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.namaUser}
                  </p>
                  <p className="truncate text-xs text-zinc-400">{user.email}</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <Icon8 name="logout" className="text-base" />
                  Keluar
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Masuk
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setOpen(false)}>
                  <Button className="w-full">Daftar</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
