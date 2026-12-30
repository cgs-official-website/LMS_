
require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (message) =>
  new Promise((resolve) => rl.question(message, resolve));

async function main() {
  const name = (await question("Super Admin name: ")).trim();
  const email = (await question("Super Admin email: "))
    .trim()
    .toLowerCase();
  const password = await question("Super Admin password: ");

  if (!name || !email || !password) {
    throw new Error("All fields are required.");
  }

  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error(
      "This email already exists. No account was changed."
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await prisma.$transaction(async (tx) => {
    await tx.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        isActive: true,
        roles: {
          create: [{ role: "SUPER_ADMIN" }],
        },
      },
    });
  });

  console.log("\nInitial Super Admin created successfully!");
  console.log("Email:", email);
  console.log("Role: SUPER_ADMIN");
}

main()
  .catch((error) => {
    console.error("\nSetup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
