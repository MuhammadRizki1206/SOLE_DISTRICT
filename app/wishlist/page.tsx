"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  Package,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useUI } from "@/app/components/ui-provider";

import { Product } from "@/app/types";
import { useCartStore } from "@/app/stores/cart.store";
import { useWishlistStore } from "@/app/stores/whislist-store";

type Sort = "newest" | "price-asc" | "price-desc" | "name";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const sortOptions: { id: Sort; label: string }[] = [
  { id: "newest", label: "Recently added" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name A-Z" },
];

export default function WishlistPage() {
  const [mounted, setMounted] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  const { toast, dialog, pickSize } = useUI();

  const items = useWishlistStore((state) => state.items);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const addToCart = useCartStore((state) => state.addItem);

  useEffect(() => {
    setMounted(true);
  }, []);

  const sortedItems = useMemo(() => {
    const list = [...items];

    switch (sort) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        // Items are appended as they are saved, so reverse = most recent first.
        return list.reverse();
    }
  }, [items, sort]);

 const handleRemove = async (id: string) => {
  const confirmed = await dialog({
    tone: "warning",
    title: "Remove item?",
    message: "Remove this sneaker from your wishlist?",
    confirmText: "Yes, remove",
    destructive: true,
  });

  if (!confirmed) return;

  removeItem(id);
  toast({ tone: "success", title: "Removed from wishlist", duration: 1800 });
};


 const handleClear = async () => {
  const confirmed = await dialog({
    tone: "warning",
    title: "Clear wishlist?",
    message: "All saved sneakers will be removed.",
    confirmText: "Clear all",
    destructive: true,
  });

  if (confirmed) clearWishlist();
};

  const handleAddToBag = async (product: Product) => {
  const size = await pickSize({
    title: "Select your size",
    subtitle: `${product.brand} ${product.name}`,
    sizes: product.sizes,
    confirmText: "Add to bag",
  });

  if (size === null) return;

  addToCart(product, size);

  const viewBag = await dialog({
    tone: "success",
    title: "Added to bag",
    message: `${product.name} (EU ${size}) added successfully.`,
    confirmText: "View bag",
    cancelText: "Keep browsing",
  });

  if (viewBag) window.location.href = "/cart";
};

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="border-b border-black/10">
        <div className="mx-auto flex max-w-360 items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#8cae38]">.</span>DISTRICT
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/orders"
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
            >
              <Package size={15} />
              <span className="hidden sm:inline">My Orders</span>
            </Link>

            <Link
              href="/cart"
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
            >
              <ShoppingBag size={15} />
              <span className="hidden sm:inline">Bag</span>
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-360 px-5 py-12 md:px-10">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to shop
        </Link>

        <div className="mt-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8cae38]">
              Your personal collection
            </p>

            <h1 className="text-4xl font-black uppercase tracking-[-2px] md:text-6xl">
              My Wishlist<span className="text-[#8cae38]">.</span>
            </h1>

            <p className="mt-3 text-xs text-black/50">
              {items.length} saved sneaker{items.length === 1 ? "" : "s"}
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-5">
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                aria-label="Sort wishlist"
                className="border border-black/15 bg-transparent px-4 py-3 text-[10px] font-black uppercase tracking-widest outline-none transition hover:border-black focus:border-black"
              >
                {sortOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>

              <button
                onClick={handleClear}
                className="text-[10px] font-black uppercase tracking-widest text-red-600 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="flex min-h-100 flex-col items-center justify-center text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#e9e9e5]">
              <Heart size={32} className="text-black/40" />
            </div>

            <h2 className="text-2xl font-black uppercase">
              Your wishlist is empty
            </h2>

            <p className="mt-3 max-w-xs text-sm leading-6 text-black/50">
              Save your favorite sneakers and keep them all in one place.
            </p>

            <Link
              href="/"
              className="mt-8 flex items-center gap-3 bg-black px-7 py-4 text-xs font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black"
            >
              Explore sneakers
              <ArrowUpRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
            {sortedItems.map((product) => (
              <article key={product.id} className="group">
                <div className="relative aspect-4/5 overflow-hidden bg-[#e9e9e5]">
                  <Link href={`/products/${product.slug}`}>
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      unoptimized
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>

                  {product.isNew && (
                    <span className="absolute left-3 top-3 bg-[#c7f36b] px-3 py-1.5 text-[9px] font-black uppercase tracking-widest">
                      New
                    </span>
                  )}

                  <button
                    onClick={() => handleRemove(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white transition hover:bg-red-100"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className="pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-black/40">
                    {product.brand}
                  </p>

                  <Link href={`/products/${product.slug}`}>
                    <h3 className="mt-2 text-sm font-black uppercase">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="mt-2 text-sm font-bold">
                    {formatPrice(product.price)}
                  </p>

                  <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                    <button
                      onClick={() => handleAddToBag(product)}
                      className="flex items-center justify-center gap-2 bg-[#171717] py-3 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black"
                    >
                      <ShoppingBag size={15} />
                      Add to Bag
                    </button>

                    <Link
                      href={`/products/${product.slug}`}
                      aria-label={`View ${product.name}`}
                      className="flex w-11 items-center justify-center border border-black/20 transition hover:bg-[#c7f36b]"
                    >
                      <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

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