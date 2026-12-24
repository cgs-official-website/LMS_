const prisma = require("./prisma");

async function main() {
  const courseId = "70d1d7da-a900-4634-82e3-31ca62d7377d";

  const lesson = await prisma.courseLesson.upsert({
    where: {
      courseId_order: {
        courseId,
        order: 1
      }
    },
    update: {
      isPublished: true
    },
    create: {
      courseId,
      title: "Introduction to JavaScript",
      description: "Watch this sample video to test lesson playback.",
      content: "Welcome to JavaScript Fundamentals! This is your first demo lesson.",
      order: 1,
      durationMinutes: 3,
      isPublished: true
    }
  });

  const existing = await prisma.courseMaterial.findFirst({
    where: {
      lessonId: lesson.id,
      title: "Sample Demo Video"
    }
  });

  const videoData = {
    title: "Sample Demo Video",
    type: "VIDEO",
    fileUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
  };

  if (existing) {
    await prisma.courseMaterial.update({
      where: { id: existing.id },
      data: videoData
    });
  } else {
    await prisma.courseMaterial.create({
      data: {
        lessonId: lesson.id,
        ...videoData
      }
    });
  }

  console.log("Demo lesson and video created successfully!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());