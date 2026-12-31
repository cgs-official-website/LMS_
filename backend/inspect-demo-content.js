const prisma = require("./prisma");

async function main() {
  const courses = await prisma.course.findMany({
    where: {
      id: {
        in: [
          "70d1d7da-a900-4634-82e3-31ca62d7377d",
          "a73d94f5-0cb0-4109-bf36-9e57c0b9fdbd",
        ],
      },
    },
    select: {
      title: true,
      lessons: {
        select: { id: true, title: true },
      },
      assignments: {
        select: {
          id: true,
          title: true,
          status: true,
          submissions: { select: { id: true, marks: true } },
        },
      },
      examinations: {
        select: {
          id: true,
          title: true,
          status: true,
          questions: { select: { id: true } },
          registrations: { select: { id: true, status: true } },
        },
      },
      enrolments: {
        select: { id: true, userId: true, status: true },
      },
    },
  });

  console.log(JSON.stringify(courses, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
