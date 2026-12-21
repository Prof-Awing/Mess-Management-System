import { PrismaClient } from "@prisma/client"; import bcrypt from "bcryptjs";
const db = new PrismaClient();
(async () => { const email = process.env.MANAGER_EMAIL!, pw = process.env.MANAGER_PASSWORD!;
  await db.user.upsert({ where: { email }, update: { role: "MANAGER" }, create: { name: "Manager", email, hash: await bcrypt.hash(pw, 10), role: "MANAGER" } });
  console.log("Manager ready:", email); })();
