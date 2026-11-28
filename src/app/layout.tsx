import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { StoreHydrator } from "@/components/app/store-hydrator";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Save — we watch your purchases", template: "%s · Save" },
  description:
    "Buy normally. Save watches prices after you buy and tells you when you can get money back.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">
        <StoreHydrator />
        {children}
      </body>
    </html>
  );
}
