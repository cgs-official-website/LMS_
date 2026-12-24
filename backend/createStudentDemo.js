
const prisma = require("./prisma");
const bcrypt = require("bcryptjs");

async function createStudentDemo() {
  try {
    const email = "student.demo@nexora.com";
    const password = "Student@12345";

    // Avoid overwriting an existing account.
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      console.log("This email already exists. No existing account was changed.");
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create or reuse demo organisation
      const organisation = await tx.organisation.upsert({
        where: { slug: "nexora-demo-college" },
        update: {},
        create: {
          name: "NEXORA Demo College",
          slug: "nexora-demo-college",
          type: "COLLEGE",
          isActive: true,
        },
      });

      // 2. Find or create demo class
      let demoClass = await tx.class.findFirst({
        where: {
          name: "M.Sc Computer Science",
          organisationId: organisation.id,
        },
      });

      if (!demoClass) {
        demoClass = await tx.class.create({
          data: {
            name: "M.Sc Computer Science",
            section: "A",
            organisationId: organisation.id,
          },
        });
      }

      // 3. Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // 4. Create student user and STUDENT role
      const user = await tx.user.create({
        data: {
          name: "Demo Student",
          email,
          password: hashedPassword,
          isActive: true,
          roles: {
            create: [{ role: "STUDENT" }],
          },
        },
      });

      // 5. Connect student to organisation
      await tx.organisationMembership.create({
        data: {
          userId: user.id,
          organisationId: organisation.id,
          status: "ACTIVE",
        },
      });

      // 6. Create student academic record
      await tx.studentRecord.create({
        data: {
          userId: user.id,
          organisationId: organisation.id,
          classId: demoClass.id,
          rollNumber: "NEXORA001",
          admissionYear: 2026,
          isActive: true,
        },
      });

      return { user, organisation, demoClass };
    });

    console.log("\nStudent demo account created successfully!");
    console.log("Name:", result.user.name);
    console.log("Email:", email);
    console.log("Password:", password);
    console.log("Organisation:", result.organisation.name);
    console.log("Class:", result.demoClass.name);
    console.log("Roll Number: NEXORA001");
  } catch (error) {
    console.error("Error creating demo account:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createStudentDemo();
