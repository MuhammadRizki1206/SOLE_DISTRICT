"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";

import { products } from "@/app/data/product";
import { useCartStore } from "@/app/stores/cart.store";
import { useWishlistStore } from "@/app/stores/whislist-store";
import { useUI } from "@/app/components/ui-provider";

const FREE_SHIPPING_THRESHOLD = 2000000;

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

export default function CartPage() {
  const { toast, dialog } = useUI();
  const [mounted, setMounted] = useState(false);

  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.getSubtotal());
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);

  const wishlistItems = useWishlistStore((state) => state.items);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const remaining = Math.max(FREE_SHIPPING_THRESHOLD - subtotal, 0);
  const progress = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);
  const unlocked = remaining === 0 && subtotal > 0;

  const suggestions = useMemo(() => {
    const inCart = new Set(items.map((item) => item.product.id));
    const brandsInCart = new Set(items.map((item) => item.product.brand));

    return products
      .filter((product) => !inCart.has(product.id))
      .sort(
        (a, b) =>
          Number(brandsInCart.has(b.brand)) -
            Number(brandsInCart.has(a.brand)) ||
          Number(b.isPopular ?? false) - Number(a.isPopular ?? false)
      )
      .slice(0, 4);
  }, [items]);

  const handleIncrease = (
    productId: string,
    size: number,
    quantity: number,
    stock: number
  ) => {
    if (quantity >= stock) {
      toast({
        tone: "warning",
        title: "Stock limit reached",
        message: `Only ${stock} pairs are available.`,
      });
      return;
    }
    updateQuantity(productId, size, quantity + 1);
  };

  const handleDecrease = (productId: string, size: number, quantity: number) => {
    if (quantity <= 1) return;
    updateQuantity(productId, size, quantity - 1);
  };

  const handleRemove = async (productId: string, size: number, name: string) => {
    const confirmed = await dialog({
      tone: "warning",
      title: "Remove item?",
      message: `Remove ${name} (EU ${size}) from your bag?`,
      confirmText: "Yes, remove",
      destructive: true,
    });

    if (!confirmed) return;

    removeItem(productId, size);
    toast({ tone: "success", title: "Removed from bag", duration: 1800 });
  };

  const handleMoveToWishlist = (
    item: (typeof items)[number]
  ) => {
    const alreadySaved = wishlistItems.some(
      (saved) => saved.id === item.product.id
    );

    if (!alreadySaved) toggleWishlist(item.product);
    removeItem(item.product.id, item.size);

    toast({
      tone: "success",
      title: "Saved for later",
      message: `${item.product.name} moved to your wishlist.`,
      duration: 2200,
    });
  };

  const handleClear = async () => {
    const confirmed = await dialog({
      tone: "warning",
      title: "Clear your bag?",
      message: "All items in your bag will be removed.",
      confirmText: "Clear bag",
      destructive: true,
    });

    if (confirmed) {
      clearCart();
      toast({ tone: "info", title: "Bag cleared", duration: 1800 });
    }
  };

  if (!mounted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f2]">
        <p className="text-xs font-black uppercase tracking-[3px]">
          Loading bag...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f5f2] pb-28 text-[#171717] lg:pb-0">
      {/* Header */}
      <header className="bg-[#171717] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#c7f36b]">.</span>DISTRICT
          </Link>

          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white/50">
            <ShieldCheck size={15} />
            Secure Shopping
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#171717] text-white">
        <div className="pointer-events-none absolute -right-10 -top-16 select-none text-[16rem] font-black leading-none tracking-[-12px] text-white/4.5 md:text-[22rem]">
          {String(totalQty).padStart(2, "0")}
        </div>

        <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-8 md:px-10 md:pb-20 md:pt-10">
          <Link
            href="/"
            className="mb-10 flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/50 transition hover:text-[#c7f36b]"
          >
            <ArrowLeft size={14} />
            Continue shopping
          </Link>

          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[4px] text-[#c7f36b]">
                <span className="h-2 w-2 rounded-full bg-[#c7f36b]" />
                Your selection
              </p>
              <h1 className="text-5xl font-black uppercase leading-[0.95] tracking-[-3px] md:text-7xl md:tracking-[-4px]">
                Shopping
                <br />
                Bag<span className="text-[#c7f36b]">.</span>
              </h1>
              <p className="mt-5 text-sm text-white/55">
                {totalQty > 0
                  ? `${totalQty} pair${totalQty === 1 ? "" : "s"} ready to go.`
                  : "Nothing here yet."}
              </p>
            </div>

            {items.length > 0 && (
              <button
                onClick={handleClear}
                className="w-fit border border-white/20 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white/70 transition hover:border-red-400 hover:text-red-400"
              >
                Clear bag
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10 md:py-14">
        {items.length === 0 ? (
          <div className="border border-black/10 bg-white px-6 py-20 text-center md:py-28">
            <div className="mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-full bg-[#c7f36b]">
              <ShoppingBag size={38} />
            </div>
            <h2 className="text-3xl font-black uppercase tracking-[-1.5px]">
              Your bag is empty
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-black/50">
              Looks like you haven&apos;t added any sneakers yet. Find your
              next pair and make a statement.
            </p>
            <Link
              href="/"
              className="mt-9 inline-flex items-center gap-3 bg-[#171717] px-9 py-5 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black"
            >
              Explore sneakers
              <ArrowUpRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_400px]">
            {/* Items */}
            <section className="space-y-5">
              {/* Free shipping tracker */}
              <div
                className={`border p-5 md:p-6 ${
                  unlocked
                    ? "border-[#c7f36b] bg-[#c7f36b]"
                    : "border-black/10 bg-white"
                }`}
              >
                <div className="mb-4 flex items-center gap-3">
                  <Truck size={20} />
                  <p className="text-[11px] font-black uppercase tracking-widest">
                    {unlocked
                      ? "Free shipping unlocked!"
                      : `Add ${formatPrice(remaining)} more for free shipping`}
                  </p>
                </div>

                <div
                  className={`relative h-2.5 w-full ${
                    unlocked ? "bg-black/15" : "bg-[#e9e9e5]"
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-700 ${
                      unlocked ? "bg-[#171717]" : "bg-[#c7f36b]"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-[9px] font-bold uppercase tracking-widest text-black/40">
                  <span>Rp 0</span>
                  <span>{formatPrice(FREE_SHIPPING_THRESHOLD)}</span>
                </div>
              </div>

              {/* Cart items */}
              {items.map((item) => {
                const stock = item.product.stock ?? 8;
                const left = stock - item.quantity;

                return (
                  <article
                    key={`${item.product.id}-${item.size}`}
                    className="group flex gap-4 border border-black/10 bg-white p-4 transition hover:border-black/30 md:gap-7 md:p-6"
                  >
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="relative aspect-4/5 w-28 shrink-0 overflow-hidden bg-[#e9e9e5] md:w-44"
                    >
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        unoptimized
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
                            {item.product.brand}
                          </p>

                          <Link href={`/products/${item.product.slug}`}>
                            <h3 className="mt-1.5 text-base font-black uppercase leading-tight tracking-tight transition hover:text-[#8da83e] md:text-xl">
                              {item.product.name}
                            </h3>
                          </Link>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="bg-[#171717] px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-white">
                              EU {item.size}
                            </span>
                            <span className="border border-black/15 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-black/50">
                              {item.product.category}
                            </span>
                          </div>

                          {left <= 2 && (
                            <p className="mt-3 text-[10px] font-black uppercase tracking-widest text-amber-600">
                              {left === 0
                                ? "Max stock in your bag"
                                : `Only ${left} more available`}
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() =>
                            handleRemove(
                              item.product.id,
                              item.size,
                              item.product.name
                            )
                          }
                          aria-label={`Remove ${item.product.name}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black/35 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
                        <div className="space-y-3">
                          <div className="flex w-fit items-center border border-black/20">
                            <button
                              onClick={() =>
                                handleDecrease(
                                  item.product.id,
                                  item.size,
                                  item.quantity
                                )
                              }
                              disabled={item.quantity <= 1}
                              aria-label="Decrease quantity"
                              className="flex h-11 w-11 items-center justify-center transition hover:bg-[#c7f36b] disabled:opacity-30 disabled:hover:bg-transparent"
                            >
                              <Minus size={14} />
                            </button>

                            <span className="w-10 text-center text-sm font-black tabular-nums">
                              {item.quantity}
                            </span>

                            <button
                              onClick={() =>
                                handleIncrease(
                                  item.product.id,
                                  item.size,
                                  item.quantity,
                                  stock
                                )
                              }
                              disabled={item.quantity >= stock}
                              aria-label="Increase quantity"
                              className="flex h-11 w-11 items-center justify-center transition hover:bg-[#c7f36b] disabled:opacity-30 disabled:hover:bg-transparent"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <button
                            onClick={() => handleMoveToWishlist(item)}
                            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/45 transition hover:text-black"
                          >
                            <Heart size={14} />
                            Save for later
                          </button>
                        </div>

                        <div className="text-right">
                          {item.quantity > 1 && (
                            <p className="text-[10px] text-black/40">
                              {formatPrice(item.product.price)} each
                            </p>
                          )}
                          <p className="text-lg font-black tracking-tight md:text-2xl">
                            {formatPrice(item.product.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Summary */}
            <aside className="h-fit lg:sticky lg:top-8">
              <div className="bg-[#171717] p-7 text-white md:p-9">
                <h2 className="mb-8 text-xs font-black uppercase tracking-[3px] text-[#c7f36b]">
                  Order Summary
                </h2>

                <div className="space-y-4 border-b border-white/15 pb-7">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/55">
                      Subtotal ({totalQty} pair{totalQty === 1 ? "" : "s"})
                    </span>
                    <span className="font-bold">{formatPrice(subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-xs">
                    <span className="text-white/55">Shipping</span>
                    <span
                      className={`font-bold ${
                        unlocked ? "text-[#c7f36b]" : "text-white/55"
                      }`}
                    >
                      {unlocked ? "Free" : "Calculated at checkout"}
                    </span>
                  </div>
                </div>

                <div className="flex items-end justify-between py-7">
                  <span className="text-xs font-black uppercase tracking-widest">
                    Estimated Total
                  </span>
                  <span className="text-3xl font-black tracking-tight">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <Link
                  href="/checkout"
                  className="flex w-full items-center justify-center gap-3 bg-[#c7f36b] px-5 py-5 text-[11px] font-black uppercase tracking-[2px] text-black transition hover:bg-white"
                >
                  Proceed to Checkout
                  <ArrowRight size={16} />
                </Link>

                <Link
                  href="/"
                  className="mt-3 flex w-full items-center justify-center border border-white/20 px-5 py-4 text-[10px] font-black uppercase tracking-widest text-white/70 transition hover:border-white hover:text-white"
                >
                  Continue Shopping
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-px border border-black/10 bg-black/10">
                {[
                  { icon: ShieldCheck, label: "Quality checked" },
                  { icon: Truck, label: "Fast delivery" },
                  { icon: RotateCcw, label: "Easy returns" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-2 bg-white px-2 py-5 text-center"
                  >
                    <Icon size={19} />
                    <p className="text-[8px] font-black uppercase tracking-widest">
                      {label}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-center text-[9px] font-bold uppercase tracking-widest text-black/40">
                Demo marketplace · No real payment
              </p>
            </aside>
          </div>
        )}

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <section className="mt-20">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
                  Complete your rotation
                </p>
                <h2 className="text-3xl font-black uppercase tracking-[-1.5px] md:text-4xl">
                  You might also like
                </h2>
              </div>

              <Link
                href="/"
                className="hidden items-center gap-2 text-[10px] font-black uppercase tracking-widest md:flex"
              >
                View all <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {suggestions.map((product) => (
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
      </div>

      {/* Sticky checkout bar (mobile) */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-[#171717] px-5 py-4 text-white lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-white/50">
                Total
              </p>
              <p className="text-lg font-black">{formatPrice(subtotal)}</p>
            </div>

            <Link
              href="/checkout"
              className="flex items-center gap-2 bg-[#c7f36b] px-6 py-4 text-[10px] font-black uppercase tracking-widest text-black"
            >
              Checkout
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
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