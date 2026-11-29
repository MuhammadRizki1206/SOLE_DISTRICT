"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  CheckCircle2,
  Package,
  MapPin,
  CreditCard,
  CalendarDays,
  Download,
} from "lucide-react";

type Order = {
  id: string;
  createdAt: string;
  status: string;
  customer: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    notes?: string;
  };
  items: {
    product: {
      id: string;
      slug?: string;
      name: string;
      brand: string;
      price: number;
      image: string;
    };
    size: number;
    quantity: number;
  }[];
  shipping: {
    id: string;
    name: string;
    description: string;
    price: number;
  };
  voucher: string;
  discount: number;
  subtotal: number;
  total: number;
  paymentMethod?: string | null;
  paymentStatus?: string;
  paymentNumber?: string;
  paidAt?: string;
};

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

const ITEM_GRID = "md:grid-cols-[1fr_60px_50px_110px_110px]";

function OrderDetailContent() {
  const params = useParams<{ id: string }>();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const orders: Order[] = JSON.parse(
        localStorage.getItem("sole-district-orders") || "[]"
      );

      const foundOrder = orders.find((item) => item.id === params.id);
      setOrder(foundOrder || null);
    } catch (error) {
      console.error(error);
      setOrder(null);
    } finally {
      setIsLoading(false);
    }
  }, [params.id]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f2]">
        <p className="text-xs font-black uppercase tracking-[3px]">
          Loading invoice...
        </p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f2] px-5 text-center">
        <h1 className="text-3xl font-black uppercase">Order Not Found.</h1>
        <p className="mt-3 text-sm text-black/50">
          We couldn&apos;t find this order in your browser storage.
        </p>
        <Link
          href="/"
          className="mt-7 bg-[#171717] px-8 py-4 text-xs font-black uppercase text-white"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  const isPaid = order.status === "paid" || order.paymentStatus === "paid";

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="border-b border-black/10 print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#8da83e]">.</span>DISTRICT
          </Link>

          <span className="text-[9px] font-black uppercase tracking-widest text-black/40">
            Order Confirmation
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 md:px-10 md:py-16">
        {/* Confirmation (not printed) */}
        <div className="mb-10 border border-black/10 bg-white p-7 text-center md:p-12 print:hidden">
          <div
            className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${
              isPaid
                ? "bg-[#e9f3d8] text-green-700"
                : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {isPaid ? <CheckCircle2 size={34} /> : <Package size={34} />}
          </div>

          <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8da83e]">
            {isPaid ? "Thank You For Your Purchase" : "Order Created"}
          </p>

          <h1 className="text-3xl font-black uppercase tracking-[-1.5px] md:text-5xl">
            {isPaid ? "Payment Successful" : "Payment Pending"}
            <span className="text-[#8da83e]">.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-black/50">
            {isPaid
              ? "Your payment has been confirmed in this demo. Your sneakers are now part of your order."
              : "Your order has been created but payment has not been confirmed yet."}
          </p>

          <div className="mt-7 inline-flex items-center gap-2 border border-black/10 px-5 py-3">
            <span className="text-[9px] font-black uppercase tracking-widest text-black/40">
              Order ID
            </span>
            <span className="text-xs font-black">{order.id}</span>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {!isPaid && (
              <Link
                href={`/payment/${order.id}`}
                className="flex items-center gap-2 bg-[#c7f36b] px-6 py-4 text-[10px] font-black uppercase tracking-widest text-black transition hover:bg-[#171717] hover:text-white"
              >
                <CreditCard size={15} />
                Pay Now
              </Link>
            )}

            <Link
              href="/order"
              className="flex items-center gap-2 border border-black/15 px-6 py-4 text-[10px] font-black uppercase tracking-widest transition hover:bg-black hover:text-white"
            >
              <Package size={15} />
              My Orders
            </Link>
          </div>
        </div>

        {/* Invoice */}
        <div
          id="invoice"
          className="border border-black/10 bg-white p-6 md:p-10"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-black/10 pb-8 md:flex-row md:items-start">
            <div>
              <p className="text-2xl font-black tracking-[-1.5px]">
                SOLE<span className="text-[#8da83e]">.</span>DISTRICT
              </p>
              <p className="mt-2 text-[9px] font-bold uppercase tracking-[2px] text-black/40">
                Your Sole. Your Statement.
              </p>
            </div>

            <div className="md:text-right">
              <h2 className="text-2xl font-black uppercase">Invoice</h2>
              <p className="mt-2 text-xs font-bold">{order.id}</p>
              <p className="mt-1 text-[10px] text-black/40">
                {formatDate(order.createdAt)}
              </p>
            </div>
          </div>

          {/* Status & Date */}
          <div className="grid grid-cols-1 gap-5 border-b border-black/10 py-7 sm:grid-cols-2">
            <div>
              <div className="mb-3 flex items-center gap-2 text-black/40">
                <CalendarDays size={15} />
                <span className="text-[9px] font-black uppercase tracking-widest">
                  Order Date
                </span>
              </div>
              <p className="text-xs font-bold">{formatDate(order.createdAt)}</p>
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2 text-black/40">
                <CreditCard size={15} />
                <span className="text-[9px] font-black uppercase tracking-widest">
                  Payment Status
                </span>
              </div>

              <span
                className={`inline-flex px-3 py-2 text-[9px] font-black uppercase tracking-widest ${
                  isPaid
                    ? "bg-green-100 text-green-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {isPaid ? "PAID" : "PENDING"}
              </span>
            </div>
          </div>

          {/* Customer */}
          <div className="grid grid-cols-1 gap-8 border-b border-black/10 py-8 md:grid-cols-2">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <MapPin size={16} />
                <h3 className="text-[10px] font-black uppercase tracking-widest">
                  Billing / Shipping Information
                </h3>
              </div>

              <p className="text-sm font-black uppercase">
                {order.customer.fullName}
              </p>

              <p className="mt-2 text-xs leading-6 text-black/60">
                {order.customer.address}
                <br />
                {order.customer.city}, {order.customer.province}
                <br />
                {order.customer.postalCode}
              </p>

              <p className="mt-3 text-xs text-black/60">
                {order.customer.phone}
              </p>

              <p className="mt-1 text-xs text-black/60">
                {order.customer.email}
              </p>

              {order.customer.notes && (
                <p className="mt-3 text-xs text-black/50">
                  Notes: {order.customer.notes}
                </p>
              )}
            </div>

            <div>
              <div className="mb-4 flex items-center gap-2">
                <Package size={16} />
                <h3 className="text-[10px] font-black uppercase tracking-widest">
                  Delivery Information
                </h3>
              </div>

              <p className="text-sm font-black uppercase">
                {order.shipping.name}
              </p>

              <p className="mt-2 text-xs text-black/50">
                {order.shipping.description}
              </p>

              <p className="mt-3 text-xs font-bold">
                Shipping Fee:{" "}
                {order.shipping.price === 0
                  ? "Free"
                  : formatPrice(order.shipping.price)}
              </p>

              {order.paymentMethod && (
                <>
                  <p className="mt-6 text-[9px] font-black uppercase tracking-widest text-black/40">
                    Payment Method
                  </p>
                  <p className="mt-2 text-xs font-bold">
                    {order.paymentMethod}
                  </p>
                </>
              )}

              {order.paymentNumber && (
                <>
                  <p className="mt-4 text-[9px] font-black uppercase tracking-widest text-black/40">
                    Payment Number
                  </p>
                  <p className="mt-2 break-all text-xs font-bold">
                    {order.paymentNumber}
                  </p>
                </>
              )}

              {order.paidAt && (
                <>
                  <p className="mt-4 text-[9px] font-black uppercase tracking-widest text-black/40">
                    Paid At
                  </p>
                  <p className="mt-2 text-xs font-bold">
                    {formatDate(order.paidAt)}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Products */}
          <div className="py-8">
            <h3 className="mb-6 text-[10px] font-black uppercase tracking-widest">
              Order Items
            </h3>

            <div
              className={`hidden grid-cols-1 border-b border-black/10 pb-3 text-[9px] font-black uppercase tracking-widest text-black/40 md:grid ${ITEM_GRID}`}
            >
              <span>Product</span>
              <span className="text-center">Size</span>
              <span className="text-center">Qty</span>
              <span className="text-right">Price</span>
              <span className="text-right">Subtotal</span>
            </div>

            <div className="divide-y divide-black/10">
              {order.items.map((item, index) => (
                <div
                  key={`${item.product.id}-${item.size}-${index}`}
                  className={`grid grid-cols-1 gap-4 py-5 md:items-center ${ITEM_GRID}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 bg-[#f0f0eb]">
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>

                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-[#8da83e]">
                        {item.product.brand}
                      </p>
                      <p className="mt-1 text-xs font-black uppercase">
                        {item.product.name}
                      </p>
                      <p className="mt-1 text-[10px] text-black/40 md:hidden">
                        Size {item.size} EU · Qty {item.quantity} ·{" "}
                        {formatPrice(item.product.price)} each
                      </p>
                    </div>
                  </div>

                  <p className="hidden text-center text-xs font-bold md:block">
                    {item.size}
                  </p>

                  <p className="hidden text-center text-xs font-bold md:block">
                    {item.quantity}
                  </p>

                  <p className="hidden text-right text-xs font-bold md:block">
                    {formatPrice(item.product.price)}
                  </p>

                  <p className="text-xs font-black md:text-right">
                    {formatPrice(item.product.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="ml-auto max-w-sm border-t border-black/10 pt-6">
            <div className="space-y-4">
              <div className="flex justify-between text-xs">
                <span className="text-black/50">Subtotal</span>
                <span className="font-bold">{formatPrice(order.subtotal)}</span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-black/50">Shipping</span>
                <span className="font-bold">
                  {order.shipping.price === 0
                    ? "Free"
                    : formatPrice(order.shipping.price)}
                </span>
              </div>

              {order.discount > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-green-700">
                    Discount {order.voucher ? `(${order.voucher})` : ""}
                  </span>
                  <span className="font-bold text-green-700">
                    -{formatPrice(order.discount)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-between border-t border-black/10 pt-6">
              <span className="text-xs font-black uppercase tracking-widest">
                Grand Total
              </span>
              <span className="text-xl font-black">
                {formatPrice(order.total)}
              </span>
            </div>
          </div>

          <div className="mt-12 border-t border-black/10 pt-7 text-center">
            <p className="text-xs font-black uppercase tracking-widest">
              Thank You For Shopping With Us.
            </p>
            <p className="mt-2 text-[9px] uppercase tracking-[2px] text-black/40">
              SOLE DISTRICT — Your Sole. Your Statement.
            </p>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row print:hidden">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 border border-black/15 px-6 py-4 text-[10px] font-black uppercase tracking-widest transition hover:bg-black hover:text-white"
          >
            <ArrowLeft size={14} />
            Back to Home
          </Link>

          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 bg-[#171717] px-6 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#8da83e] hover:text-black"
          >
            <Download size={14} />
            Print / Save as PDF
          </button>
        </div>
      </div>

      <footer className="border-t border-black/10 px-5 py-8 md:px-10 print:hidden">
        <div className="mx-auto max-w-7xl text-[9px] font-bold uppercase tracking-[2px] text-black/40">
          <p>© 2026 SOLE DISTRICT. Your Sole. Your Statement.</p>
          <p className="mt-2 text-black/30">
            Tugas kelompok: Muhammad Rizki, Siti Nur Azzahrah &amp; Sri
            Wulandari
          </p>
        </div>
      </footer>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          #invoice {
            border: none !important;
            padding: 0 !important;
          }
        }
      `}</style>
    </main>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f5f5f2]">
          <p className="text-xs font-black uppercase tracking-[3px]">
            Loading invoice...
          </p>
        </main>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}