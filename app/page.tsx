import { redirect } from "next/navigation"; import { me } from "@/lib/auth";
export default async function P() { const u = await me(); redirect(!u ? "/login" : u.role === "MANAGER" ? "/admin" : "/home"); }
