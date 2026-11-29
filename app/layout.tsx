import type { Metadata } from "next";
import "./globals.css";
import { UIProvider } from "@/app/components/ui-provider";

export const metadata: Metadata = {
  title: "SOLE DISTRICT — Your Sole. Your Statement.",
  description: "Discover your next favorite sneakers at SOLE DISTRICT.",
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