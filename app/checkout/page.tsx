"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Truck,
  Tag,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useCartStore } from "@/app/stores/cart.store";
import { useUI } from "@/app/components/ui-provider";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const couriers = [
  {
    id: "regular",
    name: "Regular Delivery",
    description: "Estimated 3–5 business days",
    price: 15000,
  },
  {
    id: "express",
    name: "Express Delivery",
    description: "Estimated 1–2 business days",
    price: 25000,
  },
  {
    id: "same-day",
    name: "Same Day Delivery",
    description: "Delivered on the same day",
    price: 35000,
  },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { toast, dialog } = useUI();

  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.getSubtotal());

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    notes: "",
  });

  const [selectedCourier, setSelectedCourier] = useState("regular");
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState("");
  const [discount, setDiscount] = useState(0);
  const [voucherMessage, setVoucherMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedShipping =
    couriers.find((courier) => courier.id === selectedCourier) ??
    couriers[0];

  const total = subtotal + selectedShipping.price - discount;

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleVoucher = () => {
    const code = voucherInput.trim().toUpperCase();

    if (!code) {
      setVoucherMessage("Please enter a voucher code.");
      setVoucher("");
      setDiscount(0);
      return;
    }

    if (code === "DISTRICT10") {
      if (subtotal < 500000) {
        setVoucherMessage("Minimum purchase is Rp500.000.");
        setVoucher("");
        setDiscount(0);
        return;
      }

      const discountAmount = Math.min(subtotal * 0.1, 100000);

      setVoucher(code);
      setDiscount(discountAmount);
      setVoucherMessage("Voucher successfully applied!");
      return;
    }

    setVoucher("");
    setDiscount(0);
    setVoucherMessage("Invalid voucher code.");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (items.length === 0) {
      toast({
        tone: "warning",
        title: "Your bag is empty",
        message: "Please add some sneakers before checkout.",
      });

      router.push("/cart");
      return;
    }

    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const orderId = `SD-${Date.now()}`;

      const order = {
        id: orderId,
        createdAt: new Date().toISOString(),
        status: "pending",
        customer: form,
        items: items.map((item) => ({
          product: item.product,
          size: item.size,
          quantity: item.quantity,
        })),
        shipping: selectedShipping,
        voucher,
        discount,
        subtotal,
        total,
        paymentMethod: null,
      };

      const existingOrders = JSON.parse(
        localStorage.getItem("sole-district-orders") || "[]"
      );

      localStorage.setItem(
        "sole-district-orders",
        JSON.stringify([order, ...existingOrders])
      );

      await dialog({
        tone: "success",
        title: "Order created!",
        message: "Your order details have been saved. Continue to payment.",
        confirmText: "Continue",
        cancelText: null,
      });

      router.push(`/payment/${orderId}`);
    } catch (error) {
      console.error("Checkout error:", error);

      toast({
        tone: "error",
        title: "Something went wrong",
        message: "Unable to create your order. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f2] px-5 text-center">
        <h1 className="text-3xl font-black uppercase">
          Your bag is empty.
        </h1>
        <p className="mt-3 text-sm text-black/50">
          Add some sneakers before proceeding to checkout.
        </p>
        <Link
          href="/"
          className="mt-7 bg-[#171717] px-8 py-4 text-xs font-black uppercase tracking-widest text-white"
        >
          Explore Sneakers
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="border-b border-black/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link
            href="/"
            className="text-xl font-black tracking-[-1.5px]"
          >
            SOLE<span className="text-[#8da83e]">.</span>DISTRICT
          </Link>

          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-black/40">
            <ShieldCheck size={15} />
            Secure Checkout
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-16">
        {/* Heading */}
        <div className="mb-10">
          <Link
            href="/cart"
            className="mb-7 flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-black/50 hover:text-black"
          >
            <ArrowLeft size={14} />
            Back to Shopping Bag
          </Link>

          <p className="mb-3 text-[10px] font-black uppercase tracking-[4px] text-[#8da83e]">
            Almost Yours
          </p>

          <h1 className="text-4xl font-black uppercase tracking-[-2px] md:text-6xl">
            Checkout<span className="text-[#8da83e]">.</span>
          </h1>

          <p className="mt-3 text-sm text-black/50">
            Complete your information and review your order.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_390px]"
        >
          {/* Left: Form */}
          <div className="space-y-8">
            {/* Shipping Address */}
            <section className="border border-black/10 bg-white p-6 md:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center bg-[#f0f0eb]">
                  <MapPin size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase tracking-widest">
                    Shipping Address
                  </h2>
                  <p className="mt-1 text-[10px] text-black/40">
                    Where should we deliver your sneakers?
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Full Name *
                  </label>
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    placeholder="Enter your full name"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none transition focus:border-[#8da83e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Phone Number *
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    maxLength={20}
                    pattern="[0-9+() -]{8,20}"
                    title="Enter a valid phone number."
                    placeholder="08xxxxxxxxxx"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Email Address *
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    placeholder="example@email.com"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Complete Address *
                  </label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    required
                    rows={3}
                    maxLength={500}
                    placeholder="Street name, house number, neighborhood, etc."
                    className="w-full resize-none border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    City *
                  </label>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    required
                    placeholder="Your city"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Province *
                  </label>
                  <input
                    name="province"
                    value={form.province}
                    onChange={handleChange}
                    required
                    placeholder="Your province"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Postal Code *
                  </label>
                  <input
                    name="postalCode"
                    value={form.postalCode}
                    onChange={handleChange}
                    required
                    maxLength={10}
                    placeholder="Postal code"
                    className="w-full border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-[10px] font-black uppercase tracking-widest">
                    Delivery Notes
                  </label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    rows={2}
                    maxLength={300}
                    placeholder="Optional instructions for the courier"
                    className="w-full resize-none border border-black/15 bg-[#f5f5f2] px-4 py-4 text-sm outline-none focus:border-[#8da83e]"
                  />
                </div>
              </div>
            </section>

            {/* Courier */}
            <section className="border border-black/10 bg-white p-6 md:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center bg-[#f0f0eb]">
                  <Truck size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase tracking-widest">
                    Delivery Method
                  </h2>
                  <p className="mt-1 text-[10px] text-black/40">
                    Select your preferred delivery service.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {couriers.map((courier) => (
                  <label
                    key={courier.id}
                    className={`flex cursor-pointer items-center justify-between gap-4 border p-4 transition ${
                      selectedCourier === courier.id
                        ? "border-[#8da83e] bg-[#f8faef]"
                        : "border-black/10 hover:border-black/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="courier"
                        value={courier.id}
                        checked={selectedCourier === courier.id}
                        onChange={() => setSelectedCourier(courier.id)}
                        className="accent-[#8da83e]"
                      />

                      <div>
                        <p className="text-xs font-black uppercase">
                          {courier.name}
                        </p>
                        <p className="mt-1 text-[10px] text-black/45">
                          {courier.description}
                        </p>
                      </div>
                    </div>

                    <p className="shrink-0 text-xs font-black">
                      {formatPrice(courier.price)}
                    </p>
                  </label>
                ))}
              </div>

              <p className="mt-4 text-[9px] text-black/40">
                * Delivery fees and estimated times are simulated for this demo.
              </p>
            </section>

            {/* Voucher */}
            <section className="border border-black/10 bg-white p-6 md:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center bg-[#f0f0eb]">
                  <Tag size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase tracking-widest">
                    Promo Code
                  </h2>
                  <p className="mt-1 text-[10px] text-black/40">
                    Got a voucher? Apply it here.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  value={voucherInput}
                  onChange={(event) => setVoucherInput(event.target.value)}
                  placeholder="Enter promo code"
                  className="min-w-0 flex-1 border border-black/15 bg-[#f5f5f2] px-4 py-4 text-xs font-bold uppercase outline-none focus:border-[#8da83e]"
                />

                <button
                  type="button"
                  onClick={handleVoucher}
                  className="bg-[#171717] px-7 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#8da83e] hover:text-black"
                >
                  Apply
                </button>
              </div>

              {voucherMessage && (
                <p
                  className={`mt-3 text-xs font-bold ${
                    discount > 0 ? "text-green-700" : "text-red-500"
                  }`}
                >
                  {voucherMessage}
                </p>
              )}

              <p className="mt-4 text-[10px] text-black/40">
                Demo voucher: DISTRICT10 — 10% off, max Rp100.000, minimum
                purchase Rp500.000.
              </p>
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="h-fit border border-black/10 bg-white p-6 md:p-8 lg:sticky lg:top-8">
            <h2 className="mb-7 text-xs font-black uppercase tracking-[3px]">
              Order Summary
            </h2>

            <div className="mb-7 space-y-5 border-b border-black/10 pb-7">
              {items.map((item) => (
                <div
                  key={`${item.product.id}-${item.size}`}
                  className="flex gap-4"
                >
                  <div className="relative h-20 w-20 shrink-0 bg-[#f0f0eb]">
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />

                    <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#171717] text-[9px] font-black text-white">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <p className="text-[9px] font-black uppercase tracking-widest text-[#8da83e]">
                      {item.product.brand}
                    </p>

                    <p className="mt-1 text-xs font-black uppercase leading-4">
                      {item.product.name}
                    </p>

                    <p className="mt-1 text-[10px] text-black/40">
                      Size {item.size} EU
                    </p>

                    <p className="mt-2 text-xs font-bold">
                      {formatPrice(item.product.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4 border-b border-black/10 pb-6">
              <div className="flex justify-between text-xs">
                <span className="text-black/50">Subtotal</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>

              <div className="flex justify-between text-xs">
                <span className="text-black/50">Shipping</span>
                <span className="font-bold">
                  {formatPrice(selectedShipping.price)}
                </span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-green-700">Discount</span>
                  <span className="font-bold text-green-700">
                    -{formatPrice(discount)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between py-6">
              <span className="text-xs font-black uppercase tracking-widest">
                Total
              </span>

              <span className="text-xl font-black">
                {formatPrice(total)}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-3 bg-[#171717] px-5 py-5 text-[10px] font-black uppercase tracking-[2px] text-white transition hover:bg-[#8da83e] hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Processing..." : "Continue to Payment"}
              {!isSubmitting && <ArrowRight size={15} />}
            </button>

            <div className="mt-6 flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-widest text-black/40">
              <CheckCircle2 size={13} />
              Demo checkout
            </div>
          </aside>
        </form>
      </div>

      <footer className="border-t border-black/10 px-5 py-8 md:px-10">
        <div className="mx-auto max-w-7xl text-[9px] font-bold uppercase tracking-[2px] text-black/40">
          © 2026 SOLE DISTRICT. Your Sole. Your Statement.
        </div>
      </footer>
    </main>
  );
}