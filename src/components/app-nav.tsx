import { SiteNav, type NavItem } from "@/components/site-nav";
import { readSession } from "@/lib/session";

function itemsFor(session: Awaited<ReturnType<typeof readSession>>): NavItem[] {
  const items: NavItem[] = [
    { href: "/", label: "Cars", icon: "garage" },
    { href: "/garages", label: "Garages", icon: "garages" },
    { href: "/licences", label: "Licences", icon: "licences" },
  ];
  if (session.state === "person") {
    items.push({ href: "/account", label: "Plan", icon: "plan" });
    if (session.access.superAdmin) items.push({ href: "/admin", label: "Admin", icon: "admin" });
  }
  return items;
}

export async function AppNav({ placement }: { placement: "header" | "bar" }) {
  const session = await readSession();
  return <SiteNav items={itemsFor(session)} placement={placement} />;
}
