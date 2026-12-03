"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  ShoppingBag,
  ArrowUpRight,
  Heart,
  Menu,
  X,
  Plus,
  Package,
  Zap
} from "lucide-react";

import { products } from "@/app/data/product";
import { useCartStore } from "@/app/stores/cart.store";
import { useUI } from "@/app/components/ui-provider";

const brands = [
  "All",
  "Nike",
  "Adidas",
  "New Balance",
  "Asics",
  "Puma",
  "Onitsuka Tiger",
  "Converse",
  "Vans",
  "Salomon",
  "Reebok",
];

const teamMembers = ["Muhammad Rizki", "Siti Nur Azzahrah", "Sri Wulandari"];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

export default function Home() {
  const { toast, pickSize } = useUI();

  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [activeBrand, setActiveBrand] = useState("All");
  const [mobileMenu, setMobileMenu] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.items);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesBrand =
        activeBrand === "All" || product.brand === activeBrand;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.brand.toLowerCase().includes(search.toLowerCase());

      return matchesBrand && matchesSearch;
    });
  }, [activeBrand, search]);

  const handleAddToCart = async (product: (typeof products)[number]) => {
    const size = await pickSize({
      title: "Select your size",
      subtitle: `${product.brand} ${product.name}`,
      sizes: product.sizes,
      confirmText: "Add to bag",
    });

    if (size === null) return;

    addItem(product, size);

    toast({
      tone: "success",
      title: "Added to bag",
      message: `${product.name} (EU ${size})`,
    });
  };

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Announcement */}
      {/* Announcement */}
<Link
  href="/flash-sale"
  className="flex items-center justify-center gap-2 bg-[#c7f36b] px-4 py-2 text-center text-[10px] font-black uppercase tracking-[2px] transition hover:bg-white"
>
  <Zap size={12} />
  Flash sale simulation · Free shipping above Rp 2.000.000
</Link>

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f5f5f2]/95 backdrop-blur-md">
        <div className="mx-auto flex h-19 max-w-360 items-center justify-between px-5 md:px-10">
          <Link
            href="/"
            className="text-2xl font-black tracking-[-2px] md:text-3xl"
          >
            SOLE<span className="text-[#8cae38]">.</span>DISTRICT
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-bold uppercase tracking-wider md:flex">
            <Link href="/" className="hover:text-[#8cae38]">
              Home
            </Link>
            <a href="#collection" className="hover:text-[#8cae38]">
              Shop
            </a>
            <a href="#brands" className="hover:text-[#8cae38]">
              Brands
            </a>
            <a href="#about" className="hover:text-[#8cae38]">
              About
            </a>
            <a href="#team" className="hover:text-[#8cae38]">
              Team
            </a>
          </nav>

          <div className="flex items-center gap-4">
            
            <Link
              href="/order"
              className="flex items-center gap-2 text-sm font-bold"
            >
              <Package size={21} strokeWidth={1.8} />
              <span className="hidden md:inline">ORDERS</span>
            </Link>

            <Link
              href="/wishlist"
              className="flex items-center gap-2 text-sm font-bold"
            >
              <Heart size={21} strokeWidth={1.8} />
              <span className="hidden md:inline">SAVED</span>
            </Link>

            <Link
              href="/cart"
              className="relative flex items-center gap-2 text-sm font-bold"
            >
              <ShoppingBag size={21} strokeWidth={1.8} />
              <span className="hidden md:inline">BAG</span>
              <span className="absolute -right-3 -top-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#c7f36b] px-1 text-[10px] font-black">
                {mounted ? totalItems : 0}
              </span>
            </Link>

            <button
              className="md:hidden"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Toggle navigation"
            >
              {mobileMenu ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-black/10 bg-[#f5f5f2] p-5 md:hidden">
            <nav className="flex flex-col gap-5 text-sm font-bold uppercase">
              <Link href="/" onClick={() => setMobileMenu(false)}>
                Home
              </Link>
              <a href="#collection" onClick={() => setMobileMenu(false)}>
                Shop
              </a>
              <a href="#brands" onClick={() => setMobileMenu(false)}>
                Brands
              </a>
              <a href="#about" onClick={() => setMobileMenu(false)}>
                About
              </a>
              <a href="#team" onClick={() => setMobileMenu(false)}>
                Team
              </a>
              <Link href="/order" onClick={() => setMobileMenu(false)}>
                My Orders
              </Link>
              <Link href="/wishlist" onClick={() => setMobileMenu(false)}>
                Saved
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-360 px-5 pt-8 md:px-10 md:pt-12">
        <div className="relative min-h-117.5 overflow-hidden bg-[#171717] md:min-h-142.5">
          <Image
            src="https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1800"
            alt="Streetwear sneaker collection"
            fill
            priority
            unoptimized
            className="object-cover opacity-50"
          />

          <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/40 to-transparent" />

          <div className="relative z-10 flex min-h-117.5 flex-col items-start justify-center px-7 py-12 text-white md:min-h-142.5 md:px-16">
            <div className="mb-6 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#c7f36b]" />
              <span className="text-[10px] font-bold uppercase tracking-[4px]">
                The sneaker culture destination
              </span>
            </div>

            <h1 className="max-w-187.5 text-5xl font-black uppercase leading-[0.95] tracking-[-3px] md:text-8xl md:tracking-[-6px]">
              STEP INTO
              <br />
              YOUR <span className="text-[#c7f36b]">STYLE.</span>
            </h1>

            <p className="mt-7 max-w-95 text-sm leading-7 text-white/70">
              Discover the latest drops, iconic silhouettes, and timeless
              sneakers. Your next statement starts here.
            </p>

            <a
              href="#collection"
              className="mt-9 flex items-center gap-4 bg-[#c7f36b] px-7 py-4 text-xs font-black uppercase tracking-wider text-black transition hover:bg-white"
            >
              Explore Collection
              <ArrowUpRight size={17} />
            </a>
          </div>

          <div className="absolute bottom-6 right-7 hidden text-right text-white/60 md:block">
            <p className="text-[10px] font-bold tracking-[3px]">EST. 2026</p>
            <p className="mt-1 text-xs">FOR THE CULTURE.</p>
          </div>
        </div>
      </section>

      {/* Brand Strip */}
      <section id="brands" className="mx-auto max-w-360 px-5 py-12 md:px-10">
        <p className="mb-7 text-center text-[10px] font-bold uppercase tracking-[4px] text-black/40">
          Curated from the best
        </p>

        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-5">
          {["Nike", "Adidas", "New Balance", "Asics", "Puma"].map((brand) => (
            <button
              key={brand}
              onClick={() => {
                setActiveBrand(brand);
                document.getElementById("collection")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className="text-xl font-black uppercase tracking-[-1px] text-black/50 transition hover:text-black md:text-2xl"
            >
              {brand}
            </button>
          ))}
        </div>
      </section>

      {/* Collection */}
      <section
        id="collection"
        className="mx-auto max-w-360 px-5 pb-24 md:px-10"
      >
        <div className="mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8cae38]">
              Find your next pair
            </p>
            <h2 className="text-4xl font-black uppercase tracking-[-2px] md:text-5xl">
              Latest <span className="text-black/30">Drops.</span>
            </h2>
          </div>

          <div className="flex h-12 items-center gap-3 border-b border-black/20 md:w-70">
            <Search size={18} className="text-black/50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sneakers..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-black/40"
            />
          </div>
        </div>

        {/* Brand Filter */}
        <div className="mb-9 flex flex-wrap gap-2">
          {brands.map((brand) => (
            <button
              key={brand}
              onClick={() => setActiveBrand(brand)}
              className={`px-5 py-3 text-[10px] font-black uppercase tracking-wider transition ${
                activeBrand === brand
                  ? "bg-[#171717] text-white"
                  : "border border-black/15 text-black/60 hover:border-black hover:text-black"
              }`}
            >
              {brand}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-2 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article key={product.id} className="group">
                <Link
                  href={`/products/${product.slug}`}
                  className="relative block aspect-4/5 overflow-hidden bg-[#e9e9e5]"
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    unoptimized
                    className="object-cover transition duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 50vw, 25vw"
                  />

                  {product.isNew && (
                    <span className="absolute left-3 top-3 bg-[#c7f36b] px-3 py-2 text-[9px] font-black uppercase tracking-wider">
                      New Drop
                    </span>
                  )}

                  <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white opacity-0 transition group-hover:opacity-100">
                    <ArrowUpRight size={17} />
                  </span>
                </Link>

                <div className="pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-black/40">
                      {product.brand}
                    </span>
                    {product.isPopular && (
                      <span className="text-[9px] font-bold uppercase text-[#8cae38]">
                        Popular
                      </span>
                    )}
                  </div>

                  <Link href={`/products/${product.slug}`}>
                    <h3 className="text-sm font-black uppercase tracking-tight transition hover:text-[#8cae38]">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="mt-2 text-sm font-bold">
                    {formatPrice(product.price)}
                  </p>

                  <button
                    onClick={() => handleAddToCart(product)}
                    className="mt-4 flex w-full items-center justify-center gap-2 border border-black/20 py-3 text-[10px] font-black uppercase tracking-wider transition hover:border-[#c7f36b] hover:bg-[#c7f36b]"
                  >
                    <Plus size={15} />
                    Add to bag
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="py-24 text-center">
            <Search size={32} className="mx-auto mb-4 text-black/30" />
            <h3 className="text-xl font-black uppercase">No sneakers found</h3>
            <p className="mt-2 text-sm text-black/50">
              Try another keyword or brand.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setActiveBrand("All");
              }}
              className="mt-5 text-xs font-bold underline"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="mt-14 flex justify-center">
          <p className="text-[10px] font-bold uppercase tracking-[3px] text-black/40">
            Showing {filteredProducts.length} sneakers
          </p>
        </div>
      </section>

      {/* Bottom Banner */}
      <section id="about" className="bg-[#c7f36b] px-5 py-20 text-center">
        <p className="mb-4 text-[10px] font-black uppercase tracking-[4px]">
          More than just sneakers
        </p>
        <h2 className="text-4xl font-black uppercase tracking-[-2px] md:text-6xl">
          WALK YOUR WAY.
        </h2>
        <p className="mx-auto mt-5 max-w-md text-sm text-black/60">
          Find the pair that speaks your identity. Make every step count.
        </p>
      </section>

      {/* Team */}
      <section id="team" className="mx-auto max-w-360 px-5 py-20 md:px-10">
        <div className="mb-10 text-center">
          <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8cae38]">
            Group project
          </p>
          <h2 className="text-4xl font-black uppercase tracking-[-2px] md:text-5xl">
            Meet the team<span className="text-[#8cae38]">.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm text-black/50">
            SOLE DISTRICT dibuat sebagai tugas kelompok oleh:
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {teamMembers.map((name, index) => (
            <div
              key={name}
              className="border border-black/10 bg-white p-7 text-center transition hover:border-black"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center bg-[#171717] text-lg font-black text-[#c7f36b]">
                {getInitials(name)}
              </div>
              <p className="text-sm font-black uppercase tracking-tight">
                {name}
              </p>
              <p className="mt-2 text-[9px] font-bold uppercase tracking-widest text-black/40">
                Member {String(index + 1).padStart(2, "0")}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#171717] px-5 py-12 text-white md:px-10">
        <div className="mx-auto flex max-w-360 flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-black tracking-[-2px]">
              SOLE<span className="text-[#c7f36b]">.</span>DISTRICT
            </h2>
            <p className="mt-2 text-[10px] uppercase tracking-[2px] text-white/40">
              Your Sole. Your Statement.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-[10px] font-bold uppercase tracking-widest text-white/60">
            <a href="#collection" className="hover:text-[#c7f36b]">
              Shop
            </a>
            <a href="#brands" className="hover:text-[#c7f36b]">
              Brands
            </a>
            <a href="#team" className="hover:text-[#c7f36b]">
              Team
            </a>
            <Link href="/order" className="hover:text-[#c7f36b]">
              My Orders
            </Link>
            <Link href="/cart" className="hover:text-[#c7f36b]">
              Shopping Bag
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-360 flex-col justify-between gap-2 border-t border-white/10 pt-6 text-[10px] text-white/30 md:flex-row">
          <p>© 2026 SOLE DISTRICT. DEMO MARKETPLACE PROJECT.</p>
          <p>
            Tugas kelompok: Muhammad Rizki, Siti Nur Azzahrah &amp; Sri
            Wulandari
          </p>
        </div>
      </footer>
    </main>
  );
}