import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Outfit } from "next/font/google";
import { Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AppNav } from "@/components/app-nav";
import { OobxFrame } from "@/components/oobx-frame";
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
    "A yearly garage log for servicing, parts changed, what you paid, and the licences that come due.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${fraunces.variable} ${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pb-28 md:max-w-5xl md:px-6 md:pb-16">
          <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-6">
            <Link href="/" className="min-w-0">
              <p className="font-mono text-[0.62rem] tracking-[0.18em] text-muted-foreground uppercase">
                Service bay
              </p>
              <p className="truncate font-heading text-xl leading-none tracking-tight md:text-3xl">Bay Ledger</p>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                aria-label="Settings"
                className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-muted"
              >
                <Settings className="size-5" aria-hidden />
                <span className="hidden sm:inline">Settings</span>
              </Link>
              <Suspense fallback={<div className="hidden h-10 w-64 rounded-lg bg-muted md:block" />}>
                <div className="hidden md:block">
                  <AppNav placement="header" />
                </div>
              </Suspense>
            </div>
          </header>
          <main className="flex-1 pt-4 md:pt-0">{children}</main>
          <footer className="mt-10 border-t pt-4 text-xs leading-relaxed text-muted-foreground md:mt-16">
            ₦1,000 a year. Amounts are in Nigerian naira. Dates and “due soon” use today in Lagos, and a
            service counts as soon when it is inside 30 days or 1,000 km.
          </footer>
        </div>
        <Suspense fallback={null}>
          <AppNav placement="bar" />
        </Suspense>
        <Suspense fallback={null}>
          <OobxFrame />
        </Suspense>
      </body>
    </html>
  );
}
