"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CarFront, FileBadge, Shield, Wallet, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  icon: "garage" | "garages" | "licences" | "plan" | "admin";
};

const icons = {
  garage: CarFront,
  garages: Wrench,
  licences: FileBadge,
  plan: Wallet,
  admin: Shield,
};

function active(path: string, href: string): boolean {
  if (href === "/") return path === "/" || path.startsWith("/vehicles");
  return path === href || path.startsWith(`${href}/`);
}

export function SiteNav({ items, placement }: { items: NavItem[]; placement: "header" | "bar" }) {
  const path = usePathname();
  if (placement === "bar") {
    return (
      <nav
        aria-label="Garage"
        className="fixed inset-x-0 bottom-0 z-30 grid border-t bg-card/95 px-1 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = icons[item.icon];
          const current = active(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[0.7rem] font-medium",
                current ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex gap-1" aria-label="Garage">
      {items.map((item) => {
        const current = active(path, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium",
              current ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
