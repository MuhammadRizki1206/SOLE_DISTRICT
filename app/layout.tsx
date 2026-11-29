import type { Metadata } from "next";
import "./globals.css";
import { UIProvider } from "@/app/components/ui-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://NAMA-PROYEK.vercel.app"),
  title: "SOLE DISTRICT — Your Sole. Your Statement.",
  description:
    "Discover your next favorite sneakers at SOLE DISTRICT. Tugas kelompok oleh Muhammad Rizki, Siti Nur Azzahrah, dan Sri Wulandari.",
  authors: [
    { name: "Muhammad Rizki" },
    { name: "Siti Nur Azzahrah" },
    { name: "Sri Wulandari" },
  ],
  openGraph: {
    title: "SOLE DISTRICT — Your Sole. Your Statement.",
    description: "Discover your next favorite sneakers at SOLE DISTRICT.",
    siteName: "SOLE DISTRICT",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "SOLE DISTRICT",
    description: "Your Sole. Your Statement.",
  },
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