"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  CreditCard,
  Package,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";

type Order = {
  id: string;
  createdAt: string;
  status: string;
  items: {
    product: {
      id: string;
      name: string;
      brand: string;
      price: number;
      image: string;
    };
    size: number;
    quantity: number;
  }[];
  shipping: {
    name: string;
    price: number;
  };
  total: number;
  paymentMethod?: string | null;
  paymentStatus?: string;
  paidAt?: string;
};

type Filter = "all" | "pending" | "paid" | "expired";

const PAYMENT_WINDOW_SECONDS = 24 * 60 * 60;

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));

const isPaidOrder = (order: Order) =>
  order.status === "paid" || order.paymentStatus === "paid";

const isExpiredOrder = (order: Order) => {
  if (isPaidOrder(order)) return false;
  const elapsed = Math.floor(
    (Date.now() - new Date(order.createdAt).getTime()) / 1000
  );
  return elapsed >= PAYMENT_WINDOW_SECONDS;
};

const getState = (order: Order): Exclude<Filter, "all"> => {
  if (isPaidOrder(order)) return "paid";
  if (isExpiredOrder(order)) return "expired";
  return "pending";
};

const statusStyle: Record<Exclude<Filter, "all">, string> = {
  paid: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  expired: "bg-red-100 text-red-700",
};

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "paid", label: "Paid" },
  { id: "expired", label: "Expired" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    try {
      const stored: Order[] = JSON.parse(
        localStorage.getItem("sole-district-orders") || "[]"
      );

      const sorted = [...stored].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setOrders(sorted);
    } catch (error) {
      console.error(error);
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      all: orders.length,
      pending: 0,
      paid: 0,
      expired: 0,
    };

    orders.forEach((order) => {
      result[getState(order)] += 1;
    });

    return result;
  }, [orders]);

  const filteredOrders = useMemo(
    () =>
      filter === "all"
        ? orders
        : orders.filter((order) => getState(order) === filter),
    [orders, filter]
  );

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f2]">
        <p className="text-xs font-black uppercase tracking-[3px]">
          Loading orders...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="border-b border-black/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#8da83e]">.</span>DISTRICT
          </Link>

          <Link
            href="/cart"
            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
          >
            <ShoppingBag size={15} />
            Bag
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12 md:px-10 md:py-16">
        <Link
          href="/"
          className="mb-8 flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 transition hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to shop
        </Link>

        <div className="mb-10">
          <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8da83e]">
            Order History
          </p>
          <h1 className="text-4xl font-black uppercase tracking-[-2px] md:text-6xl">
            My Orders<span className="text-[#8da83e]">.</span>
          </h1>
          <p className="mt-3 text-sm text-black/50">
            {orders.length} order{orders.length === 1 ? "" : "s"} saved in this
            browser.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="border border-black/10 bg-white px-6 py-16 text-center md:py-24">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#f0f0eb]">
              <Package size={30} />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-[-1px]">
              No orders yet
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-black/50">
              Once you check out, your orders will show up here.
            </p>
            <Link
              href="/"
              className="mt-8 inline-flex items-center gap-2 bg-[#171717] px-8 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#8da83e] hover:text-black"
            >
              Start Shopping
              <ArrowUpRight size={14} />
            </Link>
          </div>
        ) : (
          <>
            {/* Filters */}
            <div className="mb-8 flex flex-wrap gap-2">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`border px-5 py-3 text-[10px] font-black uppercase tracking-widest transition ${
                    filter === item.id
                      ? "border-black bg-black text-white"
                      : "border-black/15 hover:border-black"
                  }`}
                >
                  {item.label}
                  <span
                    className={`ml-2 ${
                      filter === item.id ? "text-white/60" : "text-black/40"
                    }`}
                  >
                    {counts[item.id]}
                  </span>
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <div className="border border-black/10 bg-white px-6 py-14 text-center">
                <p className="text-xs font-black uppercase tracking-widest">
                  No {filter} orders
                </p>
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className="mt-4 text-[10px] font-bold uppercase underline"
                >
                  Show all orders
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredOrders.map((order) => {
                  const state = getState(order);
                  const totalQty = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );
                  const previewItems = order.items.slice(0, 3);
                  const extraItems = order.items.length - previewItems.length;

                  return (
                    <article
                      key={order.id}
                      className="border border-black/10 bg-white"
                    >
                      {/* Top bar */}
                      <div className="flex flex-col justify-between gap-3 border-b border-black/10 px-6 py-5 sm:flex-row sm:items-center md:px-8">
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-black/40">
                            Order ID
                          </p>
                          <p className="mt-1 break-all text-sm font-black">
                            {order.id}
                          </p>
                          <p className="mt-1 text-[10px] text-black/40">
                            {formatDate(order.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`inline-flex w-fit px-3 py-2 text-[9px] font-black uppercase tracking-widest ${statusStyle[state]}`}
                        >
                          {state}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="space-y-4 px-6 py-6 md:px-8">
                        {previewItems.map((item, index) => (
                          <div
                            key={`${item.product.id}-${item.size}-${index}`}
                            className="flex items-center gap-4"
                          >
                            <div className="relative h-16 w-16 shrink-0 bg-[#f0f0eb]">
                              <Image
                                src={item.product.image}
                                alt={item.product.name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-[9px] font-black uppercase tracking-widest text-[#8da83e]">
                                {item.product.brand}
                              </p>
                              <p className="mt-1 truncate text-xs font-black uppercase">
                                {item.product.name}
                              </p>
                              <p className="mt-1 text-[10px] text-black/40">
                                Size {item.size} EU · Qty {item.quantity}
                              </p>
                            </div>

                            <p className="text-xs font-black">
                              {formatPrice(item.product.price * item.quantity)}
                            </p>
                          </div>
                        ))}

                        {extraItems > 0 && (
                          <p className="text-[10px] font-bold uppercase tracking-widest text-black/40">
                            +{extraItems} more item{extraItems === 1 ? "" : "s"}
                          </p>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex flex-col justify-between gap-5 border-t border-black/10 bg-[#fafaf8] px-6 py-5 md:flex-row md:items-center md:px-8">
                        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-black/40">
                              Total ({totalQty} pair{totalQty === 1 ? "" : "s"})
                            </p>
                            <p className="mt-1 text-lg font-black">
                              {formatPrice(order.total)}
                            </p>
                          </div>

                          {order.paymentMethod && (
                            <div>
                              <p className="text-[9px] font-black uppercase tracking-widest text-black/40">
                                Paid with
                              </p>
                              <p className="mt-1 text-xs font-bold">
                                {order.paymentMethod}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-3">
                          {state === "pending" && (
                            <Link
                              href={`/payment/${order.id}`}
                              className="flex items-center gap-2 bg-[#171717] px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#8da83e] hover:text-black"
                            >
                              <CreditCard size={14} />
                              Pay Now
                            </Link>
                          )}

                          <Link
                            href={`/orders/${order.id}`}
                            className="flex items-center gap-2 border border-black/15 px-5 py-3 text-[10px] font-black uppercase tracking-widest transition hover:bg-black hover:text-white"
                          >
                            <ReceiptText size={14} />
                            View Invoice
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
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