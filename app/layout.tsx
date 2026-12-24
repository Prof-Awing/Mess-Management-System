import "./globals.css"; import { Plus_Jakarta_Sans } from "next/font/google"; import { Toaster } from "@/components/ui";
const font = Plus_Jakarta_Sans({ subsets: ["latin"] });
export const dynamic = "force-dynamic"; export const metadata = { title: "Mess Meals" };
export default function L({ children }: { children: React.ReactNode }) { return <html lang="en"><body className={font.className}>{children}<Toaster /></body></html>; }
