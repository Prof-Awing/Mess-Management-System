import "./globals.css"; import Link from "next/link"; import { me } from "@/lib/auth"; import { logout } from "./actions";
export const dynamic = "force-dynamic"; export const metadata = { title: "Meal Management" };
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await me();
  return <html lang="en"><body>
    {u && <nav><div><b>Meal Management</b><Link href="/dashboard">My meals</Link>
      {u.role === "MANAGER" && <><Link href="/manager">Manage</Link><Link href="/verify">Verify QR</Link></>}</div>
      <form action={logout}><button className="ghost">Log out</button></form></nav>}
    <main>{children}</main></body></html>;
}
