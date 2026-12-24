
const prisma = require("./prisma");

async function main() {
  // Get existing Programming category
  const category = await prisma.courseCategory.findFirst({
    where: {
      slug: "programming",
      isActive: true,
    },
  });

  if (!category) {
    throw new Error("Programming category not found.");
  }

  // Get existing demo creator
  const creator = await prisma.user.findUnique({
    where: {
      id: "cc01892a-5407-4eba-be9f-04cb3e16cbc4",
    },
  });

  if (!creator) {
    throw new Error("Demo creator not found.");
  }

  // Create or update paid course
  const course = await prisma.course.upsert({
    where: {
      slug: "python-programming-paid-demo",
    },
    update: {
      accessType: "PAID",
      status: "PUBLISHED",
    },
    create: {
      title: "Python Programming - Paid Demo Course",
      slug: "python-programming-paid-demo",
      description:
        "Learn Python programming fundamentals with practical examples and hands-on lessons.",
      categoryId: category.id,
      level: "BEGINNER",
      accessType: "PAID",
      status: "PUBLISHED",
      organisationId: null,
      createdById: creator.id,
    },
  });

  // Create or update package
  const coursePackage = await prisma.coursePackage.upsert({
    where: {
      courseId_name: {
        courseId: course.id,
        name: "Basic Package",
      },
    },
    update: {
      price: 499,
      durationDays: 30,
      isActive: true,
    },
    create: {
      courseId: course.id,
      name: "Basic Package",
      description: "30-day access to the Python Programming course.",
      price: 499,
      durationDays: 30,
      isActive: true,
    },
  });

  console.log("Paid demo course created successfully!");
  console.log("Course:", course.title);
  console.log("Course ID:", course.id);
  console.log("Package:", coursePackage.name);
  console.log("Price: Rs. 499");
}

main()
  .catch((error) => {
    console.error("Error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
