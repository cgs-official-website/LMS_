const prisma = require("./prisma");

async function main() {
  const creatorId = "cc01892a-5407-4eba-be9f-04cb3e16cbc4";

  const category = await prisma.courseCategory.upsert({
    where: { slug: "programming" },
    update: { isActive: true },
    create: {
      name: "Programming",
      slug: "programming",
      description: "Programming and software development courses",
      isActive: true
    }
  });

  const course = await prisma.course.upsert({
    where: { slug: "javascript-fundamentals-demo" },
    update: {
      status: "PUBLISHED",
      accessType: "FREE",
      organisationId: null,
      categoryId: category.id
    },
    create: {
      title: "JavaScript Fundamentals - Demo Course",
      slug: "javascript-fundamentals-demo",
      description: "Learn JavaScript fundamentals, variables, functions, arrays, objects and basic programming concepts.",
      categoryId: category.id,
      level: "BEGINNER",
      accessType: "FREE",
      status: "PUBLISHED",
      organisationId: null,
      createdById: creatorId
    }
  });

  console.log("DEMO CATEGORY:", category);
  console.log("DEMO COURSE:", course);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
