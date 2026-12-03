"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  CheckCircle2,
  Play,
  RotateCcw,
  ShoppingBag,
  XCircle,
  Zap,
} from "lucide-react";

import { products } from "@/app/data/product";
import { useCartStore } from "@/app/stores/cart.store";
import { useUI } from "@/app/components/ui-provider";
import { useSpamGuard } from "@/app/hooks/use-spam-guard";

/* ------------------------------ Config ------------------------------ */

const FLASH_STOCK = 20;
const FLASH_DISCOUNT = 0.4;

const TICK_MS = 250;
const TICKS_PER_SECOND = 1000 / TICK_MS;
const WAVE_TICKS = 48; // lonjakan traffic berlangsung ±12 detik
const MAX_TICKS = 160;

const CAPACITY_PER_TICK = 150; // kapasitas server ±600 request/detik
const ADMIT_PER_TICK = 100; // waiting room melepas ±400 user/detik
const CDN_PASS = 0.35; // hanya 35% request yang lolos ke server utama
const RATE_BLOCK = 0.15; // 15% request berlebih ditolak (429)
const RACE_RATE = 0.15; // peluang race condition tanpa atomic stock

const HOLD_SECONDS = 120;

/* ------------------------------ Types ------------------------------- */

type Layers = {
  cdn: boolean;
  rateLimit: boolean;
  queue: boolean;
  atomic: boolean;
};

type Sim = {
  layers: Layers;
  users: number;
  tick: number;
  incoming: number;
  load: number;
  queue: number;
  retryPool: number;
  accepted: number;
  failedTotal: number;
  limitedTotal: number;
  soldOutTotal: number;
  totalRequests: number;
  peakLoad: number;
  peakQueue: number;
  crashed: boolean;
  history: number[];
  finished: boolean;
};

type Phase = "idle" | "countdown" | "running";

type ShopperStatus = "idle" | "queued" | "bought";

const NO_PROTECTION: Layers = {
  cdn: false,
  rateLimit: false,
  queue: false,
  atomic: false,
};

const FULL_PROTECTION: Layers = {
  cdn: true,
  rateLimit: true,
  queue: true,
  atomic: true,
};

const layerInfo: {
  key: keyof Layers;
  title: string;
  desc: string;
  real: string;
}[] = [
  {
    key: "cdn",
    title: "CDN / Edge Cache",
    desc: "Halaman, gambar, dan data statis dilayani dari server terdekat, bukan server utama.",
    real: "Vercel Edge Network atau Cloudflare. Katalog dan gambar produk di-cache, jadi server utama hanya menangani request dinamis seperti checkout.",
  },
  {
    key: "rateLimit",
    title: "Rate Limiting",
    desc: "Request berlebih dari satu user atau IP ditolak dengan HTTP 429.",
    real: "Upstash Ratelimit atau Vercel Firewall. Hook useSpamGuard di aplikasi ini adalah versi sisi tampilannya.",
  },
  {
    key: "queue",
    title: "Waiting Room (Antrean)",
    desc: "Hanya sebagian user yang masuk ke checkout per detik. Sisanya mengantre dengan tertib.",
    real: "Antrean virtual seperti Queue-it, atau antrean berbasis Redis atau SQS yang melepas user secara bertahap.",
  },
  {
    key: "atomic",
    title: "Atomic Stock Update",
    desc: "Pengurangan stok dilakukan dalam satu operasi, jadi tidak mungkin terjual melebihi stok.",
    real: "Query UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0, atau Redis DECR. Mencegah race condition.",
  },
];

/* ---------------------------- Simulation ---------------------------- */

// Bentuk lonjakan: sangat tinggi di awal, lalu menurun.
const RAW_WEIGHTS = Array.from({ length: WAVE_TICKS }, (_, i) =>
  Math.exp(-i / 10)
);
const WEIGHT_SUM = RAW_WEIGHTS.reduce((total, value) => total + value, 0);
const WEIGHTS = RAW_WEIGHTS.map((value) => value / WEIGHT_SUM);

const initialSim = (layers: Layers, users: number): Sim => ({
  layers,
  users,
  tick: 0,
  incoming: 0,
  load: 0,
  queue: 0,
  retryPool: 0,
  accepted: 0,
  failedTotal: 0,
  limitedTotal: 0,
  soldOutTotal: 0,
  totalRequests: 0,
  peakLoad: 0,
  peakQueue: 0,
  crashed: false,
  history: [],
  finished: false,
});

function step(s: Sim): Sim {
  if (s.finished) return s;

  const { layers, users } = s;
  const t = s.tick;

  const arrivals = t < WAVE_TICKS ? users * WEIGHTS[t] : 0;
  const incoming = arrivals + s.retryPool;

  // 1. CDN menyerap sebagian besar request statis
  let origin = layers.cdn ? incoming * CDN_PASS : incoming;

  // 2. Rate limiting menolak request berlebih
  let limited = 0;
  if (layers.rateLimit) {
    limited = origin * RATE_BLOCK;
    origin -= limited;
  }

  // 3. Waiting room atau langsung ke server
  let queue = s.queue;
  let processed = 0;
  let failed = 0;
  let load = 0;

  if (layers.queue) {
    queue += origin;
    processed = Math.min(queue, ADMIT_PER_TICK);
    queue -= processed;
    load = (processed / CAPACITY_PER_TICK) * 100;
  } else {
    // Server yang kewalahan malah makin lambat (thrashing)
    const effective =
      origin > CAPACITY_PER_TICK * 1.5
        ? CAPACITY_PER_TICK * 0.6
        : CAPACITY_PER_TICK;
    processed = Math.min(origin, effective);
    failed = origin - processed;
    load = (origin / CAPACITY_PER_TICK) * 100;
  }

  // 4. Pengurangan stok
  const remaining = Math.max(0, FLASH_STOCK - s.accepted);
  let accepted = 0;
  let soldOut = 0;

  if (remaining > 0) {
    // Tanpa atomic update, beberapa request membaca stok yang sama
    // secara bersamaan, sehingga order yang diterima bisa melebihi stok.
    const allowed = layers.atomic
      ? remaining
      : remaining + Math.floor(processed * RACE_RATE);
    accepted = Math.min(processed, allowed);
    soldOut = processed - accepted;
  } else {
    soldOut = processed;
  }

  const totalAccepted = s.accepted + accepted;

  // Stok habis: antrean langsung dialihkan ke halaman "sold out"
  if (totalAccepted >= FLASH_STOCK && layers.queue && queue > 0) {
    soldOut += queue;
    queue = 0;
  }

  // Pengguna yang gagal mencoba lagi (retry storm). Dengan rate limit
  // dan backoff, jumlah retry jauh lebih kecil.
  const retryPool = failed * (layers.rateLimit ? 0.2 : 0.8) + limited * 0.2;

  const nextTick = t + 1;
  const finished =
    (nextTick >= WAVE_TICKS && queue < 1 && retryPool < 1) ||
    nextTick >= MAX_TICKS;

  return {
    ...s,
    tick: nextTick,
    incoming: finished ? 0 : incoming,
    load: finished ? 0 : load,
    queue,
    retryPool,
    accepted: totalAccepted,
    failedTotal: s.failedTotal + failed,
    limitedTotal: s.limitedTotal + limited,
    soldOutTotal: s.soldOutTotal + soldOut,
    totalRequests: s.totalRequests + incoming,
    peakLoad: Math.max(s.peakLoad, load),
    peakQueue: Math.max(s.peakQueue, queue),
    crashed: s.crashed || (!layers.queue && load > 150),
    history: [...s.history, Math.min(load, 300)],
    finished,
  };
}

/* ------------------------------ Helpers ----------------------------- */

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const n = (value: number) => Math.round(value).toLocaleString("id-ID");

const formatClock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60
  ).padStart(2, "0")}`;

const loadColor = (load: number) =>
  load > 100 ? "bg-red-500" : load > 80 ? "bg-amber-400" : "bg-[#c7f36b]";

function Metric({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "bad" | "good";
}) {
  const color =
    tone === "bad" ? "text-red-600" : tone === "good" ? "text-[#4d6b14]" : "";

  return (
    <div className="border border-black/10 bg-white p-4">
      <p className="text-[9px] font-black uppercase tracking-widest text-black/40">
        {label}
      </p>
      <p
        className={`mt-2 text-2xl font-black tabular-nums tracking-tight ${color}`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-[10px] text-black/40">{sub}</p>}
    </div>
  );
}

const flashProduct = products.find((item) => item.isPopular) ?? products[0];
const FLASH_PRICE = Math.round((flashProduct.price * (1 - FLASH_DISCOUNT)) / 1000) * 1000;

/* ------------------------------- Page ------------------------------- */

export default function FlashSalePage() {
  const { toast, pickSize } = useUI();
  const addItem = useCartStore((state) => state.addItem);

  const startGuard = useSpamGuard({
    maxClicks: 3,
    windowMs: 2000,
    message:
      "Kamu menekan tombol terlalu cepat. Di flash sale sungguhan, request seperti ini dibatasi oleh rate limiting.",
  });

  const joinGuard = useSpamGuard({
    maxClicks: 3,
    windowMs: 2000,
    message:
      "Request kamu terlalu sering. Di flash sale sungguhan, server akan menolaknya dengan HTTP 429.",
  });

  const [users, setUsers] = useState(8000);
  const [layers, setLayers] = useState<Layers>(NO_PROTECTION);
  const [phase, setPhase] = useState<Phase>("idle");
  const [count, setCount] = useState(3);
  const [sim, setSim] = useState<Sim>(() => initialSim(NO_PROTECTION, 8000));

  const [myStatus, setMyStatus] = useState<ShopperStatus>("idle");
  const [myPos, setMyPos] = useState(0);
  const [myInitial, setMyInitial] = useState(1);
  const [holdLeft, setHoldLeft] = useState(HOLD_SECONDS);

  const running = phase === "running" && !sim.finished;
  const busy = phase === "countdown" || running;
  const hasRun = phase === "running" && sim.finished;

  /* Hitung mundur 3-2-1 sebelum flash sale dimulai */
  useEffect(() => {
    if (phase !== "countdown") return;

    const id = window.setTimeout(() => {
      if (count <= 1) setPhase("running");
      setCount((value) => value - 1);
    }, 1000);

    return () => window.clearTimeout(id);
  }, [phase, count]);

  /* Mesin simulasi */
  useEffect(() => {
    if (!running) return;

    const id = window.setInterval(() => {
      setSim((previous) => step(previous));
    }, TICK_MS);

    return () => window.clearInterval(id);
  }, [running]);

  /* Posisi antrean pembeli sungguhan */
  const waiting = myStatus === "queued" && myPos > 0;

  useEffect(() => {
    if (!waiting) return;

    const id = window.setInterval(() => {
      setMyPos((value) => Math.max(0, value - ADMIT_PER_TICK * 0.9));
    }, TICK_MS);

    return () => window.clearInterval(id);
  }, [waiting]);

  /* Batas waktu reservasi setelah giliran tiba */
  const holding = myStatus === "queued" && myPos <= 0 && holdLeft > 0;

  useEffect(() => {
    if (!holding) return;

    const id = window.setInterval(() => {
      setHoldLeft((value) => Math.max(0, value - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [holding]);

  const shopperState =
    myStatus === "queued" && myPos <= 0
      ? holdLeft > 0
        ? "admitted"
        : "expired"
      : myStatus;

  /* ------------------------------ Actions ------------------------------ */

  const handleStart = () => {
    if (!startGuard()) return;
    if (busy) return;

    setSim(initialSim(layers, users));
    setCount(3);
    setPhase("countdown");
  };

  const handleReset = () => {
    setPhase("idle");
    setSim(initialSim(layers, users));
  };

  const toggleLayer = (key: keyof Layers) => {
    if (busy) return;
    setLayers((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const handleJoin = () => {
    if (!joinGuard()) return;

    const start = Math.max(300, Math.round(users * 0.2));
    setMyInitial(start);
    setMyPos(start);
    setHoldLeft(HOLD_SECONDS);
    setMyStatus("queued");
  };

  const handleBuy = async () => {
    if (!joinGuard()) return;

    const size = await pickSize({
      title: "Select your size",
      subtitle: `${flashProduct.brand} ${flashProduct.name} · Flash price`,
      sizes: flashProduct.sizes,
      confirmText: "Add to bag",
    });

    if (size === null) return;

    // stock: 1 membatasi pembelian 1 pasang per orang di bag
    addItem(
      {
        ...flashProduct,
        id: `flash-${flashProduct.id}`,
        price: FLASH_PRICE,
        stock: 1,
      },
      size
    );

    setMyStatus("bought");
    toast({
      tone: "success",
      title: "Flash sale item secured",
      message: `${flashProduct.name} (EU ${size}) added to your bag.`,
    });
  };

  /* ------------------------------ Derived ------------------------------ */

  const oversold = Math.max(0, sim.accepted - FLASH_STOCK);
  const stockLeft = Math.max(0, FLASH_STOCK - sim.accepted);
  const elapsed = sim.tick / TICKS_PER_SECOND;
  const overloaded = running && sim.load > 100 && !sim.layers.queue;

  const chartW = 600;
  const chartH = 160;
  const maxLoad = 300;
  const divisor = Math.max(WAVE_TICKS - 1, sim.history.length - 1);
  const points = sim.history
    .map((value, index) => {
      const x = (index / divisor) * chartW;
      const y = chartH - (value / maxLoad) * chartH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const limitY = chartH - (100 / maxLoad) * chartH;

  const hints: string[] = [];
  if (hasRun) {
    if (sim.peakLoad > 100 && !sim.layers.queue) {
      hints.push(
        "Aktifkan Waiting Room supaya server hanya menerima sebanyak kapasitasnya."
      );
    }
    if (oversold > 0 && !sim.layers.atomic) {
      hints.push(
        "Aktifkan Atomic Stock Update supaya stok tidak terjual melebihi jumlahnya."
      );
    }
    if (sim.peakLoad > 100 && !sim.layers.cdn) {
      hints.push(
        "CDN mengurangi beban server utama dengan melayani konten statis dari edge."
      );
    }
  }

  const statusLabel =
    phase === "idle"
      ? "Ready"
      : phase === "countdown"
      ? `Starting in ${Math.max(count, 0)}`
      : sim.finished
      ? "Finished"
      : "Live";

  /* ------------------------------- Render ------------------------------ */

  return (
    <main className="min-h-screen bg-[#f5f5f2] text-[#171717]">
      {/* Header */}
      <header className="bg-[#171717] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-10">
          <Link href="/" className="text-xl font-black tracking-[-1.5px]">
            SOLE<span className="text-[#c7f36b]">.</span>DISTRICT
          </Link>

          <Link
            href="/cart"
            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/60 transition hover:text-[#c7f36b]"
          >
            <ShoppingBag size={15} />
            Bag
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-[#171717] text-white">
        <div className="mx-auto max-w-7xl px-5 pb-14 pt-6 md:px-10 md:pb-20">
          <Link
            href="/"
            className="mb-9 flex w-fit items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/50 transition hover:text-[#c7f36b]"
          >
            <ArrowLeft size={14} />
            Back to shop
          </Link>

          <p className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[4px] text-[#c7f36b]">
            <Zap size={14} />
            Traffic simulation
          </p>

          <h1 className="text-5xl font-black uppercase leading-[0.95] tracking-[-3px] md:text-7xl md:tracking-[-4px]">
            Flash sale
            <br />
            under pressure<span className="text-[#c7f36b]">.</span>
          </h1>

          <p className="mt-6 max-w-xl text-sm leading-7 text-white/55">
            Ribuan pengunjung menyerbu {FLASH_STOCK} pasang sepatu dalam
            hitungan detik. Nyalakan lapisan perlindungan satu per satu dan
            lihat bagaimana website bertahan menghadapi lonjakan traffic.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-12 md:px-10 lg:grid-cols-[360px_1fr]">
        {/* Left column */}
        <aside className="space-y-6 lg:sticky lg:top-6 lg:h-fit">
          {/* Product */}
          <div className="border border-black/10 bg-white">
            <div className="relative aspect-4/5 bg-[#e9e9e5]">
              <Image
                src={flashProduct.image}
                alt={flashProduct.name}
                fill
                unoptimized
                className="object-cover"
              />
              <span className="absolute left-4 top-4 flex items-center gap-1 bg-[#c7f36b] px-3 py-2 text-[10px] font-black uppercase tracking-widest">
                <Zap size={12} />
                -{Math.round(FLASH_DISCOUNT * 100)}% flash sale
              </span>
            </div>

            <div className="p-6">
              <p className="text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
                {flashProduct.brand}
              </p>
              <h2 className="mt-1 text-xl font-black uppercase tracking-tight">
                {flashProduct.name}
              </h2>

              <div className="mt-3 flex items-end gap-3">
                <p className="text-2xl font-black">{formatPrice(FLASH_PRICE)}</p>
                <p className="pb-1 text-xs text-black/40 line-through">
                  {formatPrice(flashProduct.price)}
                </p>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex justify-between text-[10px] font-black uppercase tracking-widest">
                  <span>Stock</span>
                  <span>
                    {phase === "idle" ? FLASH_STOCK : stockLeft} / {FLASH_STOCK}
                  </span>
                </div>
                <div className="h-2 w-full bg-[#e9e9e5]">
                  <div
                    className="h-full bg-[#171717] transition-all duration-300"
                    style={{
                      width: `${
                        ((phase === "idle" ? FLASH_STOCK : stockLeft) /
                          FLASH_STOCK) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Real shopper */}
          <div className="border border-black/10 bg-white p-6">
            <p className="text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
              Coba sebagai pembeli
            </p>
            <h3 className="mt-1 text-lg font-black uppercase tracking-tight">
              Virtual waiting room
            </h3>

            {shopperState === "idle" && (
              <>
                <p className="mt-3 text-xs leading-6 text-black/55">
                  Masuk antrean seperti pembeli sungguhan. Saat giliranmu tiba,
                  kamu punya {HOLD_SECONDS / 60} menit untuk menyelesaikan
                  pembelian dengan harga flash sale.
                </p>
                <button
                  onClick={handleJoin}
                  className="mt-5 flex w-full items-center justify-center gap-2 bg-[#171717] px-5 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black"
                >
                  <Zap size={14} />
                  Join the queue
                </button>
              </>
            )}

            {shopperState === "queued" && (
              <div className="mt-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-black/40">
                  Your position
                </p>
                <p className="mt-1 text-4xl font-black tabular-nums tracking-tight">
                  #{n(Math.ceil(myPos))}
                </p>
                <div className="mt-4 h-2 w-full bg-[#e9e9e5]">
                  <div
                    className="h-full bg-[#c7f36b] transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        (1 - myPos / myInitial) * 100
                      )}%`,
                    }}
                  />
                </div>
                <p className="mt-3 text-[10px] leading-5 text-black/45">
                  Jangan refresh halaman. Posisi antreanmu akan hilang.
                </p>
              </div>
            )}

            {shopperState === "admitted" && (
              <div className="mt-4">
                <p className="text-sm font-black uppercase text-[#4d6b14]">
                  It&apos;s your turn!
                </p>
                <p className="mt-3 text-[10px] font-black uppercase tracking-widest text-black/40">
                  Reserved for you
                </p>
                <p className="text-3xl font-black tabular-nums tracking-tight">
                  {formatClock(holdLeft)}
                </p>
                <button
                  onClick={handleBuy}
                  className="mt-5 flex w-full items-center justify-center gap-2 bg-[#c7f36b] px-5 py-4 text-[10px] font-black uppercase tracking-widest text-black transition hover:bg-[#171717] hover:text-white"
                >
                  <ShoppingBag size={14} />
                  Buy at {formatPrice(FLASH_PRICE)}
                </button>
              </div>
            )}

            {shopperState === "expired" && (
              <>
                <p className="mt-3 text-xs leading-6 text-red-600">
                  Waktu reservasi habis. Slot kamu dilepas untuk pembeli
                  berikutnya.
                </p>
                <button
                  onClick={handleJoin}
                  className="mt-5 flex w-full items-center justify-center gap-2 border border-black/20 px-5 py-4 text-[10px] font-black uppercase tracking-widest transition hover:border-black"
                >
                  <RotateCcw size={14} />
                  Join again
                </button>
              </>
            )}

            {shopperState === "bought" && (
              <>
                <p className="mt-3 flex items-center gap-2 text-xs font-bold text-[#4d6b14]">
                  <CheckCircle2 size={15} />
                  Berhasil! Produk sudah ada di bag.
                </p>
                <Link
                  href="/cart"
                  className="mt-5 flex w-full items-center justify-center gap-2 bg-[#171717] px-5 py-4 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black"
                >
                  View bag
                </Link>
              </>
            )}
          </div>
        </aside>

        {/* Right column */}
        <section className="min-w-0 space-y-6">
          {/* Controls */}
          <div className="border border-black/10 bg-white p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-black uppercase tracking-widest">
                Skenario
              </h2>

              <div className="flex gap-2">
                <button
                  onClick={() => !busy && setLayers(NO_PROTECTION)}
                  disabled={busy}
                  className="border border-black/15 px-4 py-2 text-[9px] font-black uppercase tracking-widest transition hover:border-black disabled:opacity-40"
                >
                  Tanpa proteksi
                </button>
                <button
                  onClick={() => !busy && setLayers(FULL_PROTECTION)}
                  disabled={busy}
                  className="border border-black/15 px-4 py-2 text-[9px] font-black uppercase tracking-widest transition hover:border-black disabled:opacity-40"
                >
                  Proteksi penuh
                </button>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-[10px] font-black uppercase tracking-widest">
                <span>Jumlah pengunjung</span>
                <span>{n(users)} users</span>
              </div>
              <input
                type="range"
                min={1000}
                max={20000}
                step={1000}
                value={users}
                disabled={busy}
                onChange={(event) => setUsers(Number(event.target.value))}
                className="w-full accent-[#8da83e] disabled:opacity-40"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {layerInfo.map((layer) => {
                const active = layers[layer.key];

                return (
                  <button
                    key={layer.key}
                    type="button"
                    onClick={() => toggleLayer(layer.key)}
                    disabled={busy}
                    className={`flex gap-3 border p-4 text-left transition disabled:cursor-not-allowed ${
                      active
                        ? "border-[#8da83e] bg-[#f8faef]"
                        : "border-black/10 hover:border-black/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
                        active
                          ? "border-[#8da83e] bg-[#8da83e]"
                          : "border-black/25"
                      }`}
                    >
                      {active && <CheckCircle2 size={13} />}
                    </span>
                    <span>
                      <span className="block text-xs font-black uppercase">
                        {layer.title}
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-black/50">
                        {layer.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={handleStart}
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-3 bg-[#171717] px-6 py-5 text-[11px] font-black uppercase tracking-widest text-white transition hover:bg-[#c7f36b] hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play size={16} />
                {phase === "countdown"
                  ? `Starting in ${Math.max(count, 0)}...`
                  : running
                  ? "Flash sale is live..."
                  : hasRun
                  ? "Run again"
                  : "Start flash sale"}
              </button>

              {phase !== "idle" && !busy && (
                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 border border-black/20 px-6 py-5 text-[11px] font-black uppercase tracking-widest transition hover:border-black"
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Live status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex items-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-widest ${
                  running
                    ? "bg-red-600 text-white"
                    : "bg-[#171717] text-white"
                }`}
              >
                {running && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                )}
                {statusLabel}
              </span>

              {phase === "running" && (
                <span className="text-[10px] font-black uppercase tracking-widest text-black/40">
                  {elapsed.toFixed(1)}s
                </span>
              )}
            </div>

            {overloaded && (
              <span className="bg-red-100 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-red-700">
                503 Service Unavailable · server kewalahan
              </span>
            )}
          </div>

          {/* Load gauge */}
          <div className="border border-black/10 bg-white p-6">
            <div className="mb-3 flex items-end justify-between">
              <p className="text-[10px] font-black uppercase tracking-widest">
                Beban server utama
              </p>
              <p
                className={`text-2xl font-black tabular-nums ${
                  sim.load > 100 ? "text-red-600" : ""
                }`}
              >
                {sim.load > 300 ? "300%+" : `${n(sim.load)}%`}
              </p>
            </div>
            <div className="h-4 w-full bg-[#e9e9e5]">
              <div
                className={`h-full transition-all duration-200 ${loadColor(
                  sim.load
                )}`}
                style={{ width: `${Math.min(sim.load, 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-black/40">
              Di atas 100% berarti request lebih banyak dari kapasitas server.
            </p>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Metric
              label="Traffic masuk"
              value={n(sim.incoming * TICKS_PER_SECOND)}
              sub="request / detik"
            />
            <Metric
              label="Antrean"
              value={n(sim.queue)}
              sub={`puncak ${n(sim.peakQueue)}`}
            />
            <Metric
              label="Order diterima"
              value={n(sim.accepted)}
              sub={`stok ${FLASH_STOCK} pasang`}
              tone={oversold > 0 ? "bad" : "default"}
            />
            <Metric
              label="Oversell"
              value={n(oversold)}
              sub="order melebihi stok"
              tone={oversold > 0 ? "bad" : hasRun ? "good" : "default"}
            />
            <Metric
              label="Error 503"
              value={n(sim.failedTotal)}
              sub="request gagal"
              tone={sim.failedTotal > 0 ? "bad" : "default"}
            />
            <Metric
              label="Ditolak 429"
              value={n(sim.limitedTotal)}
              sub="kena rate limit"
            />
            <Metric
              label="Sold out"
              value={n(sim.soldOutTotal)}
              sub="user ditolak halus"
            />
            <Metric
              label="Total request"
              value={n(sim.totalRequests)}
              sub="selama simulasi"
            />
          </div>

          {/* Chart */}
          <div className="border border-black/10 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-widest">
                Beban server dari waktu ke waktu
              </p>
              <p className="text-[10px] text-black/40">
                Garis putus-putus = batas kapasitas (100%)
              </p>
            </div>

            {sim.history.length === 0 ? (
              <div className="flex h-40 items-center justify-center text-xs text-black/35">
                Jalankan simulasi untuk melihat grafik.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                preserveAspectRatio="none"
                className="h-40 w-full"
              >
                <line
                  x1="0"
                  x2={chartW}
                  y1={limitY}
                  y2={limitY}
                  stroke="#dc2626"
                  strokeWidth="1.5"
                  strokeDasharray="6 5"
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  fill="none"
                  stroke={sim.peakLoad > 100 ? "#dc2626" : "#8da83e"}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  points={points}
                />
              </svg>
            )}
          </div>

          {/* Verdict */}
          {hasRun && (
            <div className="bg-[#171717] p-6 text-white md:p-8">
              <p className="text-[10px] font-black uppercase tracking-[3px] text-[#c7f36b]">
                Hasil simulasi
              </p>

              <div className="mt-5 space-y-4">
                {[
                  {
                    ok: sim.peakLoad <= 100,
                    label: "Server tetap hidup",
                    detail: `Beban puncak ${
                      sim.peakLoad > 300 ? "300%+" : `${n(sim.peakLoad)}%`
                    }`,
                  },
                  {
                    ok: oversold === 0,
                    label: "Stok akurat",
                    detail:
                      oversold === 0
                        ? `Tepat ${FLASH_STOCK} pasang terjual`
                        : `${n(oversold)} order melebihi stok`,
                  },
                  {
                    ok: sim.failedTotal === 0,
                    label: "Tidak ada user yang melihat error",
                    detail: `${n(sim.failedTotal)} request gagal`,
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-start gap-3">
                    {row.ok ? (
                      <CheckCircle2
                        size={20}
                        className="mt-0.5 shrink-0 text-[#c7f36b]"
                      />
                    ) : (
                      <XCircle
                        size={20}
                        className="mt-0.5 shrink-0 text-red-400"
                      />
                    )}
                    <div>
                      <p className="text-xs font-black uppercase tracking-wide">
                        {row.label}
                      </p>
                      <p className="mt-1 text-[11px] text-white/50">
                        {row.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t border-white/15 pt-5 text-xs leading-6 text-white/65">
                {hints.length > 0 ? (
                  <ul className="list-disc space-y-1 pl-4">
                    {hints.map((hint) => (
                      <li key={hint}>{hint}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    Konfigurasi ini aman untuk flash sale. Server stabil, stok
                    akurat, dan pengunjung tidak melihat error.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Explanation */}
      <section className="border-t border-black/10 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-10">
          <p className="mb-2 text-[10px] font-black uppercase tracking-[3px] text-[#8da83e]">
            Di dunia nyata
          </p>
          <h2 className="text-3xl font-black uppercase tracking-[-1.5px] md:text-4xl">
            Bagaimana ini ditangani
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {layerInfo.map((layer, index) => (
              <div key={layer.key} className="border border-black/10 p-6">
                <span className="flex h-9 w-9 items-center justify-center bg-[#171717] text-xs font-black text-[#c7f36b]">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-sm font-black uppercase tracking-wide">
                  {layer.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-black/55">
                  {layer.real}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 border border-dashed border-black/20 bg-[#f5f5f2] p-6">
            <h3 className="text-xs font-black uppercase tracking-widest">
              Lapisan tambahan
            </h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-black/60">
              <li>
                <strong>Auto-scaling:</strong> platform serverless seperti
                Vercel menambah instance otomatis saat traffic naik.
              </li>
              <li>
                <strong>Reservasi stok dengan batas waktu:</strong> pembeli
                yang mendapat giliran punya waktu terbatas, lalu slotnya
                dilepas (seperti hitung mundur {HOLD_SECONDS / 60} menit di
                atas).
              </li>
              <li>
                <strong>Idempotency key:</strong> mencegah satu order terbuat
                dua kali kalau user menekan tombol bayar berkali-kali.
              </li>
              <li>
                <strong>Monitoring dan alert:</strong> memantau beban server
                dan error rate secara real time.
              </li>
            </ul>
          </div>

          <p className="mt-6 text-[10px] leading-5 text-black/40">
            Catatan: ini simulasi di sisi tampilan dengan model sederhana
            (kapasitas server, antrean, dan stok dihitung per 250 ms), bukan
            pengujian beban sungguhan.
          </p>
        </div>
      </section>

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