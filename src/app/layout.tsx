import type { Metadata } from "next";
import "line-awesome/dist/line-awesome/css/line-awesome.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV. Suka Jalan Indonesia — Rental Lepas Kunci & Serah Terima Digital",
  description:
    "Sistem Informasi Verifikasi Penyewa dan Serah Terima Rental Kendaraan Lepas Kunci pada CV. Suka Jalan Indonesia (Suka Jalan Travel Kaltim).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-[#090a0f] text-white antialiased selection:bg-orange-500/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
