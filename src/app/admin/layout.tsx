import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RoleName } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/navbar";
import { Alert, Button } from "@/components/ui/primitives";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== RoleName.ADMIN_OWNER) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar user={user} />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
          <Alert variant="error" title="Akses Ditolak (403 Forbidden)">
            <p>
              Halaman ini hanya dapat diakses oleh akun berwenang dengan peran{" "}
              <strong className="text-white">Admin/Owner</strong>.
            </p>
            <div className="mt-4">
              <Link href="/kendaraan">
                <Button variant="secondary" size="sm">
                  Kembali ke Portal Penyewa
                </Button>
              </Link>
            </div>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
