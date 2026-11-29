"use client";

import { useEffect, useState } from "react";
import { Check, Ruler, X } from "lucide-react";

type SizeRow = { eu: number; us: string; uk: string; cm: string };

// Perkiraan umum. Ukuran tiap brand bisa sedikit berbeda.
const sizeChart: SizeRow[] = [
  { eu: 38, us: "5.5", uk: "5", cm: "24.0" },
  { eu: 39, us: "6.5", uk: "6", cm: "24.5" },
  { eu: 40, us: "7", uk: "6", cm: "25.0" },
  { eu: 41, us: "8", uk: "7", cm: "26.0" },
  { eu: 42, us: "8.5", uk: "7.5", cm: "26.5" },
  { eu: 43, us: "9.5", uk: "8.5", cm: "27.5" },
  { eu: 44, us: "10", uk: "9", cm: "28.0" },
  { eu: 45, us: "11", uk: "10", cm: "29.0" },
];

const measureSteps = [
  {
    title: "Letakkan kaki di kertas",
    text: "Berdirilah di atas selembar kertas, tumit rapat ke dinding.",
  },
  {
    title: "Tandai titik terpanjang",
    text: "Beri tanda di ujung jari kaki terpanjang, lalu ukur dari tepi kertas ke tanda.",
  },
  {
    title: "Cocokkan dengan tabel",
    text: "Cocokkan panjang (cm) dengan tabel. Jika di antara dua ukuran, pilih yang lebih besar.",
  },
];

type Props = {
  availableSizes: number[];
  selectedSize: number | null;
  onSelect: (size: number) => void;
  onClose: () => void;
};

export default function SizeGuideModal({
  availableSizes,
  selectedSize,
  onSelect,
  onClose,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [tab, setTab] = useState<"chart" | "measure">("chart");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleSelect = (size: number) => {
    onSelect(size);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-100 flex items-end justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 sm:items-center sm:p-6 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        onClick={(event) => event.stopPropagation()}
        className={`flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden bg-[#f5f5f2] shadow-2xl transition-all duration-300 ${
          visible
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-8 opacity-0 sm:scale-95"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between bg-[#171717] px-6 py-6 text-white">
          <div>
            <p className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[3px] text-[#c7f36b]">
              <Ruler size={14} />
              Find your fit
            </p>
            <h2
              id="size-guide-title"
              className="text-2xl font-black uppercase tracking-[-1px]"
            >
              Size Guide<span className="text-[#c7f36b]">.</span>
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-[#c7f36b] hover:text-black"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-black/10 bg-white">
          {[
            { id: "chart", label: "Size Chart" },
            { id: "measure", label: "How to Measure" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as "chart" | "measure")}
              className={`py-4 text-[10px] font-black uppercase tracking-widest transition ${
                tab === item.id
                  ? "border-b-2 border-black text-black"
                  : "border-b-2 border-transparent text-black/40 hover:text-black"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6">
          {tab === "chart" ? (
            <>
              <p className="mb-4 text-xs leading-5 text-black/50">
                Klik baris ukuran untuk langsung memilihnya. Ukuran yang
                dicoret tidak tersedia untuk sepatu ini.
              </p>

              <div className="overflow-hidden border border-black/10 bg-white">
                <div className="grid grid-cols-5 bg-[#f0f0eb] px-4 py-3 text-[9px] font-black uppercase tracking-widest text-black/50">
                  <span>EU</span>
                  <span>US</span>
                  <span>UK</span>
                  <span>CM</span>
                  <span className="text-right"> </span>
                </div>

                {sizeChart.map((row) => {
                  const available = availableSizes.includes(row.eu);
                  const active = selectedSize === row.eu;

                  return (
                    <button
                      key={row.eu}
                      type="button"
                      disabled={!available}
                      onClick={() => handleSelect(row.eu)}
                      className={`grid w-full grid-cols-5 items-center border-t border-black/5 px-4 py-3 text-left text-xs transition ${
                        active
                          ? "bg-[#c7f36b] font-black"
                          : available
                          ? "font-bold hover:bg-[#f8faef]"
                          : "cursor-not-allowed text-black/25 line-through"
                      }`}
                    >
                      <span className="font-black">{row.eu}</span>
                      <span>{row.us}</span>
                      <span>{row.uk}</span>
                      <span>{row.cm}</span>
                      <span className="flex justify-end">
                        {active && <Check size={15} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-[10px] leading-5 text-black/40">
                * Konversi bersifat perkiraan dan bisa sedikit berbeda antar
                brand. Ragu antara dua ukuran? Pilih yang lebih besar.
              </p>
            </>
          ) : (
            <ol className="space-y-5">
              {measureSteps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#171717] text-xs font-black text-[#c7f36b]">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-xs font-black uppercase tracking-wider">
                      {step.title}
                    </p>
                    <p className="mt-1 text-xs leading-6 text-black/55">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}

              <li className="border border-dashed border-black/20 bg-white p-4 text-[11px] leading-5 text-black/55">
                Tips: ukur kaki di sore hari, saat kaki sedikit lebih besar,
                dan ukur kedua kaki lalu pakai yang lebih panjang.
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}