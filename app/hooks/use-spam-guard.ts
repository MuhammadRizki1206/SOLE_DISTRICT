"use client";

import { useCallback, useRef } from "react";
import { useUI } from "@/app/components/ui-provider";

type SpamGuardOptions = {
  /** Jumlah klik maksimal di dalam jendela waktu. */
  maxClicks?: number;
  /** Jendela waktu dalam milidetik. */
  windowMs?: number;
  /** Lama tombol diblokir setelah terpicu, dalam milidetik. */
  cooldownMs?: number;
  title?: string;
  message?: string;
};

/**
 * Mengembalikan fungsi guard(). Panggil di awal handler:
 *   if (!guard()) return;
 * guard() bernilai false kalau tombol dipencet terlalu sering.
 */
export function useSpamGuard(options: SpamGuardOptions = {}) {
  const { dialog, toast } = useUI();

  const {
    maxClicks = 5,
    windowMs = 3000,
    cooldownMs = 4000,
    title = "Slow down!",
    message = "Kamu menekan tombol ini terlalu cepat. Tunggu sebentar lalu coba lagi.",
  } = options;

  const clicks = useRef<number[]>([]);
  const blockedUntil = useRef(0);
  const dialogOpen = useRef(false);

  return useCallback((): boolean => {
    const now = Date.now();

    // Masih masa blokir
    if (now < blockedUntil.current) {
      if (!dialogOpen.current) {
        const seconds = Math.ceil((blockedUntil.current - now) / 1000);
        toast({
          tone: "warning",
          title: "Tunggu sebentar",
          message: `Coba lagi dalam ${seconds} detik.`,
          duration: 1500,
        });
      }
      return false;
    }

    // Simpan hanya klik yang masih di dalam jendela waktu
    clicks.current = clicks.current.filter((time) => now - time < windowMs);
    clicks.current.push(now);

    if (clicks.current.length > maxClicks) {
      clicks.current = [];
      blockedUntil.current = now + cooldownMs;
      dialogOpen.current = true;

      void dialog({
        tone: "warning",
        title,
        message,
        confirmText: "OK, mengerti",
        cancelText: null,
      }).finally(() => {
        dialogOpen.current = false;
      });

      return false;
    }

    return true;
  }, [dialog, toast, maxClicks, windowMs, cooldownMs, title, message]);
}