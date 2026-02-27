import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const adminHash = await bcrypt.hash("admin123!", 12);
  await prisma.user.upsert({
    where: { email: "admin@promotion-zone.com" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@promotion-zone.com",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  const employees = [
    { name: "Max Müller", email: "max@promotion-zone.com" },
    { name: "Anna Schmidt", email: "anna@promotion-zone.com" },
    { name: "Jonas Weber", email: "jonas@promotion-zone.com" },
    { name: "Laura Fischer", email: "laura@promotion-zone.com" },
    { name: "Felix Wagner", email: "felix@promotion-zone.com" },
    { name: "Sophie Meyer", email: "sophie@promotion-zone.com" },
    { name: "Lukas Becker", email: "lukas@promotion-zone.com" },
    { name: "Lena Hoffmann", email: "lena@promotion-zone.com" },
  ];

  for (const emp of employees) {
    const hash = await bcrypt.hash("changeme123!", 12);
    await prisma.user.upsert({
      where: { email: emp.email },
      update: {},
      create: { ...emp, passwordHash: hash, role: "EMPLOYEE" },
    });
  }

  console.log("Seeding complete!");
  console.log("Admin: admin@promotion-zone.com / admin123!");
  console.log("Employees: <name>@promotion-zone.com / changeme123!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
