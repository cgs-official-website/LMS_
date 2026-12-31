const prisma = require("../prisma");

async function main() {
  const courseId = "70d1d7da-a900-4634-82e3-31ca62d7377d";

  // Check existing demo course
  const course = await prisma.course.findFirst({
    where: {
      id: courseId,
      organisationId: null,
      status: "PUBLISHED",
    },
  });

  if (!course) {
    throw new Error("JavaScript demo course not found or not published");
  }

  // Find existing demo examination to avoid duplicates
  let examination = await prisma.examination.findFirst({
    where: {
      courseId,
      title: "JavaScript Fundamentals - Demo Test",
    },
  });

  if (!examination) {
    examination = await prisma.examination.create({
      data: {
        courseId,
        title: "JavaScript Fundamentals - Demo Test",
        description: "A demo examination covering JavaScript fundamentals.",
        duration: 10,
        totalMarks: 5,
        passingMarks: 3,
        examFee: 0,
        status: "PUBLISHED",
      },
    });

    console.log("Demo examination created.");
  } else {
    console.log("Demo examination already exists. Reusing it.");
  }

  const questions = [
    {
      question: "Which keyword is used to declare a variable in JavaScript?",
      questionType: "MCQ",
      options: ["print", "let", "display", "echo"],
      correctAnswer: "let",
      marks: 1,
      negativeMarks: 0,
      order: 1,
    },
    {
      question: "Which symbol is used for single-line comments in JavaScript?",
      questionType: "MCQ",
      options: ["//", "##", "<!-- -->", "**"],
      correctAnswer: "//",
      marks: 1,
      negativeMarks: 0,
      order: 2,
    },
    {
      question: "Which method displays a message in the browser console?",
      questionType: "MCQ",
      options: ["console.log()", "print()", "show()", "display()"],
      correctAnswer: "console.log()",
      marks: 1,
      negativeMarks: 0,
      order: 3,
    },
    {
      question: "Which data type represents true or false?",
      questionType: "MCQ",
      options: ["String", "Number", "Boolean", "Object"],
      correctAnswer: "Boolean",
      marks: 1,
      negativeMarks: 0,
      order: 4,
    },
    {
      question: "Which operator checks strict equality in JavaScript?",
      questionType: "MCQ",
      options: ["=", "==", "===", "!="],
      correctAnswer: "===",
      marks: 1,
      negativeMarks: 0,
      order: 5,
    },
  ];

  await prisma.examinationQuestion.createMany({
    data: questions.map((question) => ({
      ...question,
      examinationId: examination.id,
    })),
    skipDuplicates: true,
  });

  const finalQuestions = await prisma.examinationQuestion.count({
    where: { examinationId: examination.id },
  });

  console.log("Examination ID:", examination.id);
  console.log("Course:", course.title);
  console.log("Total questions:", finalQuestions);
  console.log("Exam fee: 0");
  console.log("Status:", examination.status);
}

main()
  .catch((error) => {
    console.error("Demo exam creation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });