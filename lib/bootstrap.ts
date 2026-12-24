import bcrypt from "bcryptjs"; import { db } from "./db";
// The manager account comes from environment variables, never from a public sign-up.
export async function ensureManager() {
  const email = process.env.MANAGER_EMAIL?.toLowerCase().trim(), pw = process.env.MANAGER_PASSWORD; if (!email || !pw) return false;
  if (!(await db.user.findUnique({ where: { email } }))) await db.user.create({ data: { name: "Manager", email, hash: await bcrypt.hash(pw, 10), role: "MANAGER" } });
  return true;
}
