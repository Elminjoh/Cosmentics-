// Create an admin login, or reset an existing one's password.
//
//   npm run admin:create -- chelsey@example.com "a-long-password"
//
// Falls back to ADMIN_EMAIL / ADMIN_PASSWORD from .env.

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const email = (process.argv[2] ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.argv[3] ?? process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) {
    console.error('Usage: npm run admin:create -- <email> "<password of 10+ characters>"');
    process.exit(1);
  }
  const passwordHash = await hashPassword(password);
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    await prisma.adminUser.update({ where: { email }, data: { passwordHash, sessionVersion: { increment: 1 } } });
    console.log(`Password reset for ${email} (all sessions signed out).`);
  } else {
    await prisma.adminUser.create({ data: { email, passwordHash } });
    console.log(`Created admin ${email}.`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
