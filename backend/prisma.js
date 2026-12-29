
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

console.log("Prisma Client delegates:", Object.keys(prisma).filter(
  (key) => !key.startsWith("$") && !key.startsWith("_")
));

module.exports = prisma;

