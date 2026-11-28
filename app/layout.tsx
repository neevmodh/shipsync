import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/lib/store";
export const metadata: Metadata = { title: "ShipSync | Clear to Ship", description: "One shipment, one digital platform. Pre-flight checks, neutral permissions and delay-cost visibility for exporters, forwarders, customs brokers and transporters." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500&display=swap" /></head><body><StoreProvider>{children}</StoreProvider></body></html>);
}
