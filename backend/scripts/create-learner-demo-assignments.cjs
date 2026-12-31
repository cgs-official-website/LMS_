
const prisma = require("../prisma");

async function main() {
  const courseId = "70d1d7da-a900-4634-82e3-31ca62d7377d";
  const createdById = "cc01892a-5407-4eba-be9f-04cb3e16cbc4";

  const course = await prisma.course.findFirst({
    where: {
      id: courseId,
      organisationId: null,
      status: "PUBLISHED",
    },
  });

  if (!course) {
    throw new Error("JavaScript demo course not found");
  }

  const creator = await prisma.user.findUnique({
    where: { id: createdById },
  });

  if (!creator) {
    throw new Error("Assignment creator user not found");
  }

  const assignments = [
    {
      title: "JavaScript Basics - Practical Assignment",
      description:
        "Create a simple JavaScript program using variables, data types and operators.",
      instructions:
        "Write a JavaScript program that stores your name, age and department in variables. Display the details using console.log(). Explain the data types used.",
      totalMarks: 10,
    },
    {
      title: "Variables and Functions - Coding Assignment",
      description:
        "Practice JavaScript functions and variable declarations.",
      instructions:
        "Create a function called calculateTotal that accepts two numbers and returns their sum. Call the function with sample values and display the result.",
      totalMarks: 15,
    },
  ];

  for (const item of assignments) {
    const existing = await prisma.assignment.findFirst({
      where: {
        courseId,
        title: item.title,
      },
    });

    if (existing) {
      console.log("Already exists:", item.title);
      continue;
    }

    await prisma.assignment.create({
      data: {
        ...item,
        courseId,
        createdById,
        status: "PUBLISHED",
        dueDate: null,
      },
    });

    console.log("Created:", item.title);
  }

  const total = await prisma.assignment.count({
    where: {
      courseId,
      status: "PUBLISHED",
    },
  });

  console.log("Course:", course.title);
  console.log("Published assignments:", total);
}

main()
  .catch((error) => {
    console.error("Assignment creation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
