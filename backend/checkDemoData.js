const prisma = require("./prisma");

async function main() {
  const categories = await prisma.courseCategory.findMany({
    where: { isActive: true },
    select: { id: true, name: true }
  });

  const users = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, name: true, email: true },
    take: 10
  });

  console.log("CATEGORIES:", categories);
  console.log("USERS:", users);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
