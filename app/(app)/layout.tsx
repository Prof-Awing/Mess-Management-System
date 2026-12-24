import { need } from "@/lib/auth"; import { db } from "@/lib/db"; import { Nav, F, Btn } from "@/components/ui"; import { logout } from "../actions";
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await need(); const mgr = u.role === "MANAGER"; const pending = mgr ? await db.payment.count({ where: { status: "PENDING" } }) : 0;
  const items = [{ href: "/home", label: "Home", icon: "⌂", section: "Meals" }, { href: "/meals", label: "My meals", icon: "▦", section: "Meals" }, { href: "/billing", label: "Billing", icon: "৳", section: "Meals" },
    ...(mgr ? [{ href: "/admin", label: "Overview", icon: "◎", section: "Manage" }, { href: "/admin/sessions", label: "Sessions", icon: "▤", section: "Manage" }, { href: "/admin/payments", label: "Payments", icon: "✓", section: "Manage" },
      { href: "/admin/scan", label: "Scan meals", icon: "▣", section: "Manage" }, { href: "/admin/people", label: "People", icon: "☺", section: "Manage" }] : [])];
  return <div className="shell"><aside className="side"><div className="brand">Mess<i>.</i>Meals</div><Nav items={items} pending={pending} />
    <div className="who"><b>{u.name}</b>{mgr ? "Manager" : "Eater"}<F action={logout}><Btn className="s ghost" >Log out</Btn></F></div></aside><main className="page">{children}</main></div>;
}
