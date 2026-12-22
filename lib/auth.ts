import { SignJWT, jwtVerify } from "jose"; import { cookies } from "next/headers"; import { redirect } from "next/navigation"; import { db } from "./db"; import { createHash } from "crypto";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || createHash("sha256").update("mess:" + process.env.DATABASE_URL).digest("hex"));
export async function setSession(id: string) {
  const t = await new SignJWT({ id }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
  (await cookies()).set("s", t, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
}
export async function clearSession() { (await cookies()).delete("s"); }
export async function me() {
  const t = (await cookies()).get("s")?.value; if (!t) return null;
  try { const { payload } = await jwtVerify(t, key()); return await db.user.findUnique({ where: { id: payload.id as string } }); } catch { return null; }
}
// Role is always re-read from the database, so every action is authorised server-side.
export async function need(role?: "MANAGER") {
  const u = await me(); if (!u) redirect("/login");
  if (role && u.role !== role) throw new Error("Forbidden");
  return u;
}
