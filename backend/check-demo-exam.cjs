const prisma = require("./prisma");

async function main() {
  const exam = await prisma.examination.findFirst({
    where: {
      courseId: "70d1d7da-a900-4634-82e3-31ca62d7377d",
      title: "JavaScript Fundamentals - Demo Test"
    },
    select: {
      id: true,
      title: true,
      startTime: true,
      endTime: true,
      duration: true,
      status: true
    }
  });

  console.log(exam);
}

main().finally(() => prisma.$disconnect());
