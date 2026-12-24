const prisma = require("./prisma");

async function main() {
  try {
    const courses = await prisma.course.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        accessType: true,
        organisationId: true,
        createdById: true,
      },
    });

    console.log(JSON.stringify(courses, null, 2));
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
