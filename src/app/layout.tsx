import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const sans = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Hold Safe: is your Solana bag still safe to hold?", template: "%s | Hold Safe" },
  description:
    "Hold Safe checks every token in your Solana wallet with live CoinGecko onchain data and tells you, in plain words, which bags are still safe, which to watch, and which to exit.",
  applicationName: "Hold Safe",
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
