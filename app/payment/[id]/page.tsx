"use client";

import { Suspense, useEffect, useState } from "react";
import { useCartStore } from "@/app/stores/cart.store";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  Smartphone,
  Wallet,
  ShieldCheck,
  QrCode,
} from "lucide-react";
import { useUI } from "@/app/components/ui-provider";

type PaymentMethod = {
  id: string;
  name: string;
  category: string;
  number?: string;
};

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

const paymentMethods: PaymentMethod[] = [
  { id: "qris", name: "QRIS", category: "qris" },
  {
    id: "bca",
    name: "BCA Virtual Account",
    category: "bank",
    number: "880812345678901",
  },
  {
    id: "bni",
    name: "BNI Virtual Account",
    category: "bank",
    number: "881812345678902",
  },
  {
    id: "mandiri",
    name: "Mandiri Virtual Account",
    category: "bank",
    number: "882812345678903",
  },
  {
    id: "gopay",
    name: "GoPay",
    category: "ewallet",
    number: "081234567890",
  },
  {
    id: "ovo",
    name: "OVO",
    category: "ewallet",
    number: "081234567890",
  },
  {
    id: "dana",
    name: "DANA",
    category: "ewallet",
    number: "081234567890",
  },
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

function PaymentContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [selectedMethod, setSelectedMethod] = useState("qris");
  const [remainingTime, setRemainingTime] = useState(24 * 60 * 60);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [expired, setExpired] = useState(false);
  const clearCart = useCartStore((state) => state.clearCart);
  const { toast, dialog } = useUI();

  useEffect(() => {
    const orders: Order[] = JSON.parse(
      localStorage.getItem("sole-district-orders") || "[]"
    );

    const foundOrder = orders.find((item) => item.id === orderId);

    if (foundOrder) {
      setOrder(foundOrder);

      if (foundOrder.status === "paid") {
        router.replace(`/orders/${orderId}`);
        return;
      }

      const createdAt = new Date(foundOrder.createdAt).getTime();
      const elapsed = Math.floor((Date.now() - createdAt) / 1000);
      const remaining = Math.max(24 * 60 * 60 - elapsed, 0);

      setRemainingTime(remaining);
      setExpired(remaining === 0);
    }

    setIsLoading(false);
  }, [orderId, router]);

  useEffect(() => {
    if (!order || expired) return;

    const timer = window.setInterval(() => {
      setRemainingTime((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          setExpired(true);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [order, expired]);

  const selectedPayment = paymentMethods.find(
    (method) => method.id === selectedMethod
  );

  const hours = Math.floor(remainingTime / 3600);
  const minutes = Math.floor((remainingTime % 3600) / 60);
  const seconds = remainingTime % 60;

  const timer = `${String(hours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const handleCopy = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value);
    toast({ tone: "success", title: "Copied to clipboard", duration: 1500 });
  } catch {
    toast({
      tone: "info",
      title: "Copy unavailable",
      message: `Payment number: ${value}`,
      duration: 5000,
    });
  }
};

  const handlePayment = async () => {
  if (!order || !selectedPayment || isPaying || expired) return;

  const confirmed = await dialog({
    tone: "info",
    title: "Confirm demo payment?",
    message: `Simulate successful payment of ${formatPrice(order.total)} using ${selectedPayment.name}?`,
    confirmText: "Pay now",
    cancelText: "Cancel",
  });

  if (!confirmed) return;

  setIsPaying(true);

  try {
    const paymentNumber =
      selectedPayment.number || `SD${Date.now().toString().slice(-12)}`;

    const orders: Order[] = JSON.parse(
      localStorage.getItem("sole-district-orders") || "[]"
    );

    const updatedOrders = orders.map((item) =>
      item.id === order.id
        ? {
            ...item,
            status: "paid",
            paymentStatus: "paid",
            paymentMethod: selectedPayment.name,
            paymentNumber,
            paidAt: new Date().toISOString(),
          }
        : item
    );

    localStorage.setItem("sole-district-orders", JSON.stringify(updatedOrders));
    clearCart();

    await dialog({
      tone: "success",
      title: "Payment successful!",
      message: "Your demo payment has been completed.",
      confirmText: "View order",
      cancelText: null,
    });

    router.push(`/orders/${order.id}`);
  } catch (error) {
    console.error(error);

    toast({
      tone: "error",
      title: "Payment failed",
      message: "Unable to update your demo order.",
    });
  } finally {
    setIsPaying(false);
  }
};

  if (!order) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f2] px-5 text-center">
        <h1 className="text-3xl font-black uppercase">Order not found.</h1>
        <p className="mt-3 text-sm text-black/50">
          This order does not exist in your browser storage.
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

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      <header className="border-b border-black/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#8da83e]">.</span>DISTRICT
          </Link>

          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-black/40">
            <ShieldCheck size={15} />
            Demo Payment
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-16">
        <Link
          href="/cart"
          className="mb-8 flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to Shopping
        </Link>

        <div className="mb-10">
          <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8da83e]">
            Complete Your Order
          </p>

          <h1 className="text-4xl font-black uppercase tracking-[-2px] md:text-6xl">
            Payment<span className="text-[#8da83e]">.</span>
          </h1>

          <p className="mt-3 text-sm text-black/50">
            Order ID: <span className="font-bold">{order.id}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]">
          <section className="space-y-7">
            {/* Countdown */}
            <div className="flex flex-col justify-between gap-4 border border-black/10 bg-white p-6 sm:flex-row sm:items-center md:p-8">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center bg-[#f0f0eb]">
                  <Clock3 size={22} />
                </div>

                <div>
                  <p className="text-xs font-black uppercase tracking-widest">
                    Payment Deadline
                  </p>
                  <p className="mt-1 text-[10px] text-black/40">
                    Complete your payment within 24 hours.
                  </p>
                </div>
              </div>

              <div className="text-2xl font-black tabular-nums tracking-widest">
                {timer}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="border border-black/10 bg-white p-6 md:p-8">
              <h2 className="mb-2 text-sm font-black uppercase tracking-widest">
                Select Payment Method
              </h2>

              <p className="mb-7 text-[10px] text-black/40">
                Choose your preferred payment method.
              </p>

              <div className="space-y-3">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setSelectedMethod(method.id)}
                    className={`flex w-full items-center justify-between border p-4 text-left transition ${
                      selectedMethod === method.id
                        ? "border-[#8da83e] bg-[#f8faef]"
                        : "border-black/10 hover:border-black/40"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center bg-[#f0f0eb]">
                        {method.category === "qris" ? (
                          <QrCode size={19} />
                        ) : method.category === "bank" ? (
                          <CreditCard size={19} />
                        ) : (
                          <Smartphone size={19} />
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-black uppercase">
                          {method.name}
                        </p>
                        <p className="mt-1 text-[9px] uppercase tracking-widest text-black/40">
                          {method.category}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selectedMethod === method.id
                          ? "border-[#8da83e] bg-[#8da83e]"
                          : "border-black/20"
                      }`}
                    >
                      {selectedMethod === method.id && (
                        <CheckCircle2 size={13} className="text-black" />
                      )}
                    </span>
                  </button>
                ))}
              </div>

              {/* Payment Instructions */}
              <div className="mt-8 border border-dashed border-black/20 bg-[#f5f5f2] p-6">
                {selectedPayment?.category === "qris" ? (
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex h-40 w-40 flex-col items-center justify-center border-4 border-black bg-white">
                      <QrCode size={95} strokeWidth={1.2} />
                      <p className="mt-1 text-[8px] font-black tracking-widest">
                        DEMO QRIS
                      </p>
                    </div>

                    <p className="text-xs font-black uppercase">
                      Demo QRIS Code
                    </p>

                    <p className="mt-2 text-[10px] leading-5 text-black/50">
                      This is a visual placeholder, not a valid payment QR
                      code. No payment can be made by scanning it.
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-black/50">
                      {selectedPayment?.category === "bank"
                        ? "Virtual Account Number"
                        : "Payment Number"}
                    </p>

                    <div className="flex items-center justify-between gap-3">
                      <p className="break-all text-lg font-black tracking-widest">
                        {selectedPayment?.number}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          selectedPayment?.number &&
                          handleCopy(selectedPayment.number)
                        }
                        className="flex shrink-0 items-center gap-2 bg-[#171717] px-4 py-3 text-[9px] font-black uppercase text-white transition hover:bg-[#8da83e] hover:text-black"
                      >
                        <Copy size={13} />
                        Copy
                      </button>
                    </div>

                    <p className="mt-4 text-[10px] leading-5 text-black/50">
                      Demo payment number only. Do not transfer money to
                      this number.
                    </p>
                  </div>
                )}
              </div>

              {expired && (
                <div className="mt-6 border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-600">
                  Payment deadline has expired. This demo payment can no
                  longer be completed.
                </div>
              )}

              <button
                type="button"
                onClick={handlePayment}
                disabled={isPaying || expired}
                className="mt-7 flex w-full items-center justify-center gap-3 bg-[#171717] px-5 py-5 text-[10px] font-black uppercase tracking-[2px] text-white transition hover:bg-[#8da83e] hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isPaying ? "Processing..." : "Simulate Successful Payment"}
                {!isPaying && <CheckCircle2 size={15} />}
              </button>

              <p className="mt-4 text-center text-[9px] leading-5 text-black/40">
                Clicking this button simulates a successful transaction.
                No real payment will occur.
              </p>
            </div>
          </section>

          {/* Order Summary */}
          <aside className="h-fit border border-black/10 bg-white p-6 md:p-8 lg:sticky lg:top-8">
            <h2 className="mb-6 text-xs font-black uppercase tracking-[3px]">
              Payment Summary
            </h2>

            <div className="mb-6 space-y-5 border-b border-black/10 pb-6">
              <div className="flex justify-between text-xs">
                <span className="text-black/50">Subtotal</span>
                <span className="font-bold">
                  {formatPrice(order.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-black/50">Shipping</span>
                <span className="font-bold">
                  {formatPrice(order.shipping.price)}
                </span>
              </div>

              {order.discount > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-green-700">Discount</span>
                  <span className="font-bold text-green-700">
                    -{formatPrice(order.discount)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest">
                Total Payment
              </span>

              <span className="text-xl font-black">
                {formatPrice(order.total)}
              </span>
            </div>

            <div className="mt-8 border-t border-black/10 pt-6">
              <div className="flex items-start gap-3">
                <Wallet size={17} className="shrink-0 text-[#8da83e]" />

                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest">
                    Payment Protection
                  </p>
                  <p className="mt-1 text-[10px] leading-5 text-black/45">
                    This is a frontend demonstration. No banking
                    credentials or real financial transactions are used.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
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

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f5f5f2]">
          <p className="text-xs font-black uppercase tracking-[3px]">
            Loading payment...
          </p>
        </main>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}