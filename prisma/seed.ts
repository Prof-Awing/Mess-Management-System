import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = process.env.MANAGER_EMAIL?.trim().toLowerCase();
  const pw = process.env.MANAGER_PASSWORD;

  if (!email || !pw) {
    throw new Error("Missing MANAGER_EMAIL or MANAGER_PASSWORD in environment (.env).");
  }

  await db.user.upsert({
    where: { email },
    update: { role: "MANAGER" },
    create: {
      name: "Manager",
      email,
      hash: await bcrypt.hash(pw, 10),
      role: "MANAGER",
    },
  });

  console.log("Manager ready:", email);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
