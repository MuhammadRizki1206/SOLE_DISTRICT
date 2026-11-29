import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  Package,
  ShoppingBag,
} from "lucide-react";

import { products } from "@/app/data/product";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export default function NotFound() {
  const popular = products.filter((item) => item.isPopular).slice(0, 4);

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="bg-[#171717] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#c7f36b]">.</span>DISTRICT
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/orders"
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/60 transition hover:text-[#c7f36b]"
            >
              <Package size={15} />
              <span className="hidden sm:inline">My Orders</span>
            </Link>
            <Link
              href="/cart"
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/60 transition hover:text-[#c7f36b]"
            >
              <ShoppingBag size={15} />
              <span className="hidden sm:inline">Bag</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#171717] text-white">
        <div className="pointer-events-none absolute inset-x-0 -top-6 select-none text-center text-[14rem] font-black leading-none tracking-[-10px] text-white/5 md:-top-16 md:text-[26rem] md:tracking-[-20px]">
          404
        </div>

        <div className="relative mx-auto flex max-w-7xl flex-col items-center px-5 py-24 text-center md:px-10 md:py-36">
          <p className="mb-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-[4px] text-[#c7f36b]">
            <span className="h-2 w-2 rounded-full bg-[#c7f36b]" />
            Error 404
          </p>

          <h1 className="text-5xl font-black uppercase leading-[0.95] tracking-[-3px] md:text-8xl md:tracking-[-6px]">
            Wrong
            <br />
            step<span className="text-[#c7f36b]">.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-md text-sm leading-7 text-white/60">
            Halaman yang kamu cari tidak ada atau sudah dipindahkan. Tenang,
            masih banyak sneakers keren yang menunggu.
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="flex items-center justify-center gap-3 bg-[#c7f36b] px-8 py-5 text-[11px] font-black uppercase tracking-widest text-black transition hover:bg-white"
            >
              <ArrowLeft size={16} />
              Back to home
            </Link>

            <Link
              href="/#collection"
              className="flex items-center justify-center gap-3 border border-white/20 px-8 py-5 text-[11px] font-black uppercase tracking-widest text-white/80 transition hover:border-white hover:text-white"
            >
              Browse sneakers
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Popular picks */}
      {popular.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
          <div className="mb-8">
            <p className="mb-2 text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
              While you&apos;re here
            </p>
            <h2 className="text-3xl font-black uppercase tracking-[-1.5px] md:text-4xl">
              Popular right now
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {popular.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group"
              >
                <div className="relative aspect-4/5 overflow-hidden bg-[#e9e9e5]">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    unoptimized
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  {product.isNew && (
                    <span className="absolute left-3 top-3 bg-[#c7f36b] px-3 py-1.5 text-[9px] font-black uppercase tracking-wider">
                      New
                    </span>
                  )}
                </div>

                <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-black/40">
                  {product.brand}
                </p>
                <h3 className="mt-1 text-xs font-black uppercase">
                  {product.name}
                </h3>
                <p className="mt-2 text-sm font-bold">
                  {formatPrice(product.price)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-black/10 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-7xl text-[9px] font-bold uppercase tracking-[2px] text-black/40">
          <p>© 2026 SOLE DISTRICT. Your Sole. Your Statement.</p>
          <p className="mt-2 text-black/30">
            Tugas kelompok: Muhammad Rizki, Siti Nur Azzahrah &amp; Sri
            Wulandari
          </p>
        </div>
      </footer>
    </main>
  );
}