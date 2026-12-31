const prisma = require("../prisma");

async function main() {
  const exam = await prisma.examination.findFirst({
    where: {
      courseId: "70d1d7da-a900-4634-82e3-31ca62d7377d",
      title: "JavaScript Fundamentals - Demo Test",
    },
  });

  if (!exam) {
    throw new Error("Demo examination not found");
  }

  const updated = await prisma.examination.update({
    where: { id: exam.id },
    data: {
      startTime: new Date("2026-12-22T13:35:00+05:30"),
endTime: new Date("2026-12-22T14:35:00+05:30"),
    },
  });

  console.log("Exam schedule updated successfully!");
  console.log("Exam:", updated.title);
  console.log("Start:", updated.startTime);
  console.log("End:", updated.endTime);
  console.log("Duration:", updated.duration, "minutes");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });