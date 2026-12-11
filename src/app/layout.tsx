import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Outfit } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const plex = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex",
});

export const metadata: Metadata = {
  title: "Bay Ledger",
  description:
    "A garage log for servicing, parts changed, what you paid, and the licences that come due.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${fraunces.variable} ${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 pb-16 sm:px-6">
          <header className="flex flex-col gap-4 py-6 sm:flex-row sm:items-end sm:justify-between">
            <Link href="/" className="block">
              <p className="font-mono text-[0.68rem] tracking-[0.22em] text-muted-foreground uppercase">
                Service bay
              </p>
              <p className="font-heading text-3xl leading-none tracking-tight">Bay Ledger</p>
            </Link>
            <Suspense fallback={<div className="h-10 w-40 rounded-lg bg-muted" />}>
              <SiteNav />
            </Suspense>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="mt-16 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Amounts are in Nigerian naira. Dates and “due soon” use today in Lagos, and a service
            counts as soon when it is inside 30 days or 1,000 km.
          </footer>
        </div>
      </body>
    </html>
  );
}
