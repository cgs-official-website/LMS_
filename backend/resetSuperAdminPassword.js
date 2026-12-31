
require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  const email = "arun@test.com";

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new Error("Account not found");
  }

  rl.question("Enter your new password: ", async (password) => {
    try {
      if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters");
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      console.log("Password reset successfully!");
    } catch (error) {
      console.error(error.message);
    } finally {
      rl.close();
      await prisma.$disconnect();
    }
  });
}

main().catch(async (error) => {
  console.error(error);
  rl.close();
  await prisma.$disconnect();
});
