import "./globals.css"; import Link from "next/link"; import { Plus_Jakarta_Sans } from "next/font/google"; import { me } from "@/lib/auth"; import { logout } from "./actions";
const font = Plus_Jakarta_Sans({ subsets: ["latin"] });
export const dynamic = "force-dynamic"; export const metadata = { title: "Mess Meals" };
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await me();
  return <html lang="en"><body className={font.className}>
    {u && <header className="top"><nav><span className="brand">Mess<i>.</i>Meals</span><Link href="/dashboard">My meals</Link>
      {u.role === "MANAGER" && <><Link href="/manager">Manage</Link><Link href="/verify">Scan meals</Link></>}</nav>
      <form action={logout}><button className="s ghost">Log out</button></form></header>}
    <main>{children}</main></body></html>;
}
