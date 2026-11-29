import type { Metadata } from "next";
import "./globals.css";
import { UIProvider } from "@/app/components/ui-provider";

export const metadata: Metadata = {
  title: "SOLE DISTRICT — Your Sole. Your Statement.",
  description:
    "Discover your next favorite sneakers at SOLE DISTRICT. Tugas kelompok oleh Muhammad Rizki, Siti Nur Azzahrah, dan Sri Wulandari.",
  authors: [
    { name: "Muhammad Rizki" },
    { name: "Siti Nur Azzahrah" },
    { name: "Sri Wulandari" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <UIProvider>{children}</UIProvider>
      </body>
    </html>
  );
}