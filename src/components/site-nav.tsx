"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Garage", match: (path: string) => path === "/" || path.startsWith("/vehicles") },
  { href: "/licences", label: "Licences", match: (path: string) => path.startsWith("/licences") },
];

export function SiteNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1" aria-label="Garage">
      {links.map((link) => {
        const active = link.match(path);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium",
              active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
