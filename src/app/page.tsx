import Link from "next/link";
import { StatusKendaraan } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Navbar } from "@/components/navbar";
import { Button, Card, CardContent, StatusBadge } from "@/components/ui/primitives";
import { Icon8, type Icon8Name } from "@/components/ui/icon8";
import { formatRupiah } from "@/lib/format";
import { STATUS_KENDARAAN_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

const SERVICES: Array<{
  icon: Icon8Name;
  title: string;
  desc: string;
  featured?: boolean;
}> = [
  {
    icon: "key",
    title: "Sewa Lepas Kunci",
    desc: "Bawa sendiri kendaraan tanpa driver dengan harga terbaik.",
    featured: true,
  },
  {
    icon: "user-tie",
    title: "Dengan Driver",
    desc: "Driver berpengalaman, ramah, dan menguasai rute lokal.",
  },
  {
    icon: "plane",
    title: "Airport Transfer",
    desc: "Layanan jemput-antar bandara tepat waktu dan nyaman.",
  },
  {
    icon: "clock",
    title: "Sewa Harian",
    desc: "Fleksibel mulai dari 1 hari, harga transparan tanpa biaya tersembunyi.",
  },
  {
    icon: "calendar-week",
    title: "Sewa Bulanan",
    desc: "Paket bulanan hemat untuk kebutuhan jangka panjang.",
  },
  {
    icon: "building",
    title: "Corporate Rental",
    desc: "Solusi rental untuk perusahaan dengan invoice resmi.",
  },
  {
    icon: "heart",
    title: "Wedding Car",
    desc: "Armada mewah lengkap dekorasi untuk hari spesial Anda.",
  },
  {
    icon: "route",
    title: "Antar Jemput Kota",
    desc: "Layanan antar jemput antar kota dengan armada terbaik.",
  },
];

const TESTIMONIALS = [
  {
    name: "Andi Pratama",
    role: "Project Coordinator • Balikpapan – IKN",
    quote:
      "Proses verifikasi lepas kunci dan berita acara serah terima digitalnya sangat rapi. Kondisi mobil prima dan foto awal-akhir tercatat jelas.",
  },
  {
    name: "Rina Wulandari",
    role: "Pelanggan Keluarga • Samarinda",
    quote:
      "Pesan Avanza untuk perjalanan keluarga akhir pekan sangat mudah. Harga transparan, DP 30% langsung mengunci jadwal tanpa khawatir bentrok.",
  },
  {
    name: "Hendra Wijaya",
    role: "GA Corporate • Bontang",
    quote:
      "Sudah langganan untuk kebutuhan dinas kantor dan airport transfer. Driver tepat waktu, armada bersih, dan invoice resmi langsung tersedia.",
  },
];

const FAQS = [
  {
    q: "Apa saja persyaratan untuk Sewa Lepas Kunci?",
    a: "Penyewa cukup mendaftar akun, melengkapi data profil, serta mengunggah KTP dan SIM A aktif pada penyimpanan privat kami. Dokumen tambahan seperti kartu pegawai atau tiket perjalanan hanya diminta bila diperlukan oleh prosedur mitra.",
  },
  {
    q: "Berapa durasi minimal rental lepas kunci?",
    a: "Durasi minimal sewa lepas kunci adalah 1 hari (24 jam). Sistem secara otomatis memvalidasi jadwal agar tidak bertabrakan dengan pemesanan aktif lainnya.",
  },
  {
    q: "Bagaimana ketentuan DP 30%, pelunasan, dan deposit?",
    a: "Pemesanan dikunci setelah pembayaran DP 30% melalui transfer bank diverifikasi oleh admin. Pelunasan wajib diselesaikan sebelum kendaraan diserahkan, sedangkan nominal deposit mengikuti ketentuan jenis kendaraan yang dikonfirmasi mitra.",
  },
  {
    q: "Bagaimana proses serah terima dan pengembalian kendaraan?",
    a: "Saat serah terima, petugas dan penyewa memeriksa kondisi kendaraan bersama (odometer, BBM, checklist bodi/interior, perlengkapan, dan foto awal) lalu mengesahkan Berita Acara Digital dengan tanda tangan elektronik. Saat pengembalian, kondisi akhir dibandingkan langsung dengan rekaman awal.",
  },
  {
    q: "Apakah tersedia layanan Dengan Driver, Airport Transfer, dan Corporate?",
    a: "Ya. Selain lepas kunci, Suka Jalan melayani sewa dengan driver berpengalaman, antar-jemput bandara, paket bulanan, wedding car, antar-jemput antar kota, serta corporate rental dengan invoice resmi.",
  },
  {
    q: "Apakah data KTP dan SIM saya aman di sistem ini?",
    a: "Seluruh berkas identitas disimpan pada penyimpanan privat di luar direktori publik dan hanya dapat diakses oleh pemilik akun serta petugas Admin/Owner berwenang dengan jejak audit perubahan status.",
  },
];

export default async function HomePage() {
  const [user, vehicles, availableCount] = await Promise.all([
    getCurrentUser(),
    prisma.kendaraan.findMany({
      take: 4,
      orderBy: [{ statusKendaraan: "asc" }, { hargaHarian: "asc" }],
      include: { kategori: true },
    }),
    prisma.kendaraan.count({
      where: { statusKendaraan: StatusKendaraan.TERSEDIA },
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1">
        {/* 1. Minimalist Hero */}
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="pointer-events-none absolute -top-28 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-orange-500/18 blur-3xl" />

          <div className="relative mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-orange-400/35 bg-orange-500/15 px-3.5 py-1 text-xs font-semibold text-orange-200 backdrop-blur-md">
              <Icon8 name="shield-check" className="text-base text-orange-400" />
              Suka Jalan Travel Kaltim • Partner Perjalanan Sejak 2015
            </div>

            <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              Rental Mobil Profesional &amp;{" "}
              <span className="bg-gradient-to-r from-orange-400 via-orange-300 to-white bg-clip-text text-transparent">
                Serah Terima Digital
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Pilihan armada terawat untuk lepas kunci, dengan driver, airport
              transfer, hingga kebutuhan corporate di Bontang, Samarinda,
              Balikpapan, dan IKN Nusantara.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/kendaraan">
                <Button size="lg">
                  <Icon8 name="car" className="text-xl" />
                  Pilih Armada ({availableCount} Tersedia)
                </Button>
              </Link>
              <Link href={user ? "/profil" : "/register"}>
                <Button size="lg" variant="secondary">
                  <Icon8 name="user-check" className="text-xl" />
                  {user ? "Profil & Verifikasi" : "Daftar Lepas Kunci"}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Storepage Armada Pilihan (dengan Mockup / Foto Penyedia Jasa) */}
        <section id="armada" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                Storepage Armada
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">
                Unit Pilihan Siap Jalan
              </h2>
            </div>
            <Link href="/kendaraan">
              <Button variant="outline" size="sm">
                Lihat Semua Armada →
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {vehicles.map((v) => (
              <Card
                key={v.id}
                className="group flex flex-col overflow-hidden hover:border-orange-400/45"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-black/60">
                  {v.fotoUtama ? (
                    <img
                      src={v.fotoUtama}
                      alt={`${v.merk} ${v.tipe} ${v.warna}`}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-500">
                      <Icon8 name="car" className="text-5xl" />
                    </div>
                  )}
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge
                      status={v.statusKendaraan}
                      label={STATUS_KENDARAAN_LABEL[v.statusKendaraan]}
                    />
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-xs font-semibold text-orange-400">
                        {v.kategori.namaKategori}
                      </p>
                      <h3 className="text-base font-bold text-white">
                        {v.merk} {v.tipe}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-200">
                      <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5">
                        {v.tahun}
                      </span>
                      <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5">
                        {v.jumlahKursi} Kursi
                      </span>
                      <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5">
                        {v.transmisi}
                      </span>
                      <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2 py-0.5 font-mono">
                        {v.nomorPolisi}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3">
                    <p className="text-lg font-extrabold text-orange-400">
                      {formatRupiah(v.hargaHarian)}
                      <span className="text-xs font-normal text-zinc-400">
                        {" "}
                        / 24 jam
                      </span>
                    </p>
                    <Link href={`/kendaraan/${v.id}`} className="mt-3 block">
                      <Button
                        className="w-full"
                        variant={
                          v.statusKendaraan === StatusKendaraan.PERAWATAN
                            ? "outline"
                            : "primary"
                        }
                        size="sm"
                      >
                        Lihat Detail &amp; Jadwal
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 3. Layanan Kami (8 Layanan) */}
        <section
          id="layanan"
          className="border-t border-white/10 bg-white/[0.015]"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="mb-7 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                Layanan Kami
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">
                Solusi Transportasi Lengkap untuk Setiap Kebutuhan
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((svc) => (
                <Card
                  key={svc.title}
                  className={
                    svc.featured
                      ? "border-orange-400/45 bg-orange-500/[0.09] hover:border-orange-400/70"
                      : "hover:border-orange-400/35 hover:bg-white/[0.08]"
                  }
                >
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-400/35 bg-orange-500/15 text-orange-400">
                        <Icon8 name={svc.icon} className="text-2xl" />
                      </div>
                      {svc.featured && (
                        <span className="rounded-full border border-orange-400/50 bg-orange-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-200">
                          Unggulan
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white">
                      {svc.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {svc.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Tentang Kami */}
        <section id="tentang" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <Card className="overflow-hidden border-white/15">
            <CardContent className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                  Tentang Kami
                </p>
                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                  Partner Perjalanan Terpercaya Sejak 2015
                </h2>
                <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Suka Jalan adalah perusahaan rental mobil profesional dengan
                  komitmen menghadirkan pengalaman berkendara terbaik. Dengan
                  lebih dari 100 armada premium dan jaringan cabang di Bontang,
                  Samarinda, Balikpapan, dan kota lainnya, kami siap menjadi
                  partner perjalanan Anda.
                </p>
                <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Kami percaya bahwa rental mobil bukan sekadar transaksi, tapi
                  tentang membangun kepercayaan, memberikan kenyamanan, dan
                  memastikan setiap perjalanan Anda berkesan.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-4 text-center">
                  <p className="text-2xl font-extrabold text-orange-400 sm:text-3xl">
                    2015
                  </p>
                  <p className="mt-1 text-xs text-zinc-300">Melayani Sejak</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-4 text-center">
                  <p className="text-2xl font-extrabold text-white sm:text-3xl">
                    100+
                  </p>
                  <p className="mt-1 text-xs text-zinc-300">Armada Premium</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-4 text-center">
                  <p className="text-2xl font-extrabold text-orange-400 sm:text-3xl">
                    4+
                  </p>
                  <p className="mt-1 text-xs text-zinc-300">Cabang Kaltim</p>
                </div>
                <div className="col-span-3 rounded-2xl border border-orange-400/25 bg-orange-500/10 px-4 py-3 text-xs text-zinc-200 flex items-center justify-center gap-2">
                  <Icon8 name="map-marker" className="text-lg text-orange-400" />
                  Bontang • Samarinda • Balikpapan • IKN Nusantara &amp; Sekitarnya
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 5. Testimoni Pelanggan */}
        <section
          id="testimoni"
          className="border-t border-white/10 bg-white/[0.015]"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                Testimoni
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white">
                Dipercaya Pelanggan Pribadi &amp; Perusahaan
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <Card key={t.name} className="flex flex-col justify-between">
                  <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-0.5 text-orange-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Icon8 key={i} name="star" className="text-base" />
                          ))}
                        </div>
                        <Icon8
                          name="quote"
                          className="text-2xl text-white/20"
                        />
                      </div>
                      <p className="text-sm leading-relaxed text-zinc-200">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="border-t border-white/10 pt-3">
                      <p className="text-sm font-bold text-white">{t.name}</p>
                      <p className="text-xs text-zinc-400">{t.role}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <div className="mb-7 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
              FAQ
            </p>
            <h2 className="mt-1 text-2xl font-bold text-white">
              Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="glass-panel group rounded-2xl transition-colors open:border-orange-400/45"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-white">
                  <span>{item.q}</span>
                  <Icon8
                    name="chevron-down"
                    className="text-lg text-orange-400 transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <div className="border-t border-white/10 px-5 py-3.5 text-sm leading-relaxed text-zinc-300">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* 7. Contact Person (CP) */}
        <section
          id="kontak"
          className="border-t border-white/10 bg-white/[0.015] py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Card className="border-orange-400/35 bg-gradient-to-br from-orange-500/[0.12] via-white/[0.04] to-transparent">
              <CardContent className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-2 lg:col-span-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                    Contact Person (CP)
                  </p>
                  <h2 className="text-2xl font-bold text-white">
                    Siap Berangkat? Hubungi Tim Suka Jalan
                  </h2>
                  <p className="text-sm text-zinc-300">
                    Konsultasikan kebutuhan lepas kunci, sewa dengan driver,
                    corporate rental, atau wedding car langsung bersama admin
                    operasional kami.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                  <div className="rounded-xl border border-white/15 bg-black/30 p-4 space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-400">
                      <Icon8 name="phone" className="text-base" />
                      WhatsApp &amp; Telepon (24 Jam)
                    </p>
                    <p className="font-mono text-sm font-bold text-white">
                      +62 812-5550-0001
                    </p>
                    <p className="text-xs text-zinc-400">
                      Admin Operasional CV. Suka Jalan Indonesia
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-black/30 p-4 space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-400">
                      <Icon8 name="envelope" className="text-base" />
                      Email &amp; Corporate Inquiry
                    </p>
                    <p className="text-sm font-bold text-white">
                      admin@sukajalan.id
                    </p>
                    <p className="text-xs text-zinc-400">
                      Invoice resmi &amp; penawaran korporasi
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-black/30 p-4 sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-orange-400">
                        <Icon8 name="map-marker" className="text-base" />
                        Jaringan Cabang Kalimantan Timur
                      </p>
                      <p className="text-xs text-zinc-200">
                        Samarinda (Kantor Pusat) • Balikpapan • Bontang • IKN Nusantara
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href="https://wa.me/6281255500001?text=Halo%20CV.%20Suka%20Jalan%20Indonesia,%20saya%20ingin%20bertanya%20mengenai%20layanan%20rental%20mobil."
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm">
                          <Icon8 name="phone" className="text-base" />
                          Hubungi WhatsApp
                        </Button>
                      </a>
                      <Link href="/kendaraan">
                        <Button size="sm" variant="secondary">
                          Booking Online
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-black/40 py-8 text-center text-xs text-zinc-400 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4">
          <img
            src="/images/logo-sukajalan.png"
            alt="Logo Suka Jalan Indonesia"
            className="h-9 w-auto object-contain opacity-95"
          />
          <p>
            © 2026 CV. Suka Jalan Indonesia (Suka Jalan Travel Kaltim) — Partner
            Perjalanan Terpercaya Sejak 2015.
          </p>
        </div>
      </footer>
    </div>
  );
}
