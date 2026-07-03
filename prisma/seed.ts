import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Admin credentials are configurable via env, with safe dev defaults.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@fys.dev";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Nu!!A$tr0!!#001";

async function main() {
  // Non-destructive: only ensures the admin account exists/has the right
  // password. It NEVER wipes data, so accounts created by users persist
  // across restarts. For a full wipe + reseed use `npm run db:reset`.
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

  // ---------- Admin (created if missing, password synced otherwise) ----------
  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash },
    create: {
      email: ADMIN_EMAIL,
      passwordHash,
      name: "Site Admin",
      phone: "+1-555-0100",
      role: "ADMIN",
    },
  });

  console.log(`✅ Admin ready (${admin.email}).`);

  const line = "=".repeat(54);
  console.log("");
  console.log(line);
  console.log("  🔑  ADMIN LOGIN (keep these private)");
  console.log(line);
  console.log(`     Email:     ${ADMIN_EMAIL}`);
  console.log(`     Password:  ${ADMIN_PASSWORD}`);
  console.log(line);
  console.log("  Sign in at:   http://localhost:3000/login");
  console.log(line);
  console.log("");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
