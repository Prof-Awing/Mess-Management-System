import { redirect } from "next/navigation"; import { me } from "@/lib/auth";
export default async function P() { redirect((await me()) ? "/dashboard" : "/login"); }
