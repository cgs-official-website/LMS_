const prisma = require("./prisma");

async function clearDemoPurchases() {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // Delete only enrolments created through course purchases
      const enrolments = await tx.enrolment.deleteMany({
        where: {
          purchaseId: { not: null },
        },
      });

      // Delete all course purchase records
      // Related PaymentTransaction records are cascade-deleted
      const purchases = await tx.coursePurchase.deleteMany({});

      return { enrolments, purchases };
    });

    console.log("Purchase cleanup completed successfully.");
    console.log("Purchase-linked enrolments deleted:", result.enrolments.count);
    console.log("Course purchases deleted:", result.purchases.count);
    console.log("Related payment transactions were cascade-deleted.");
  } catch (error) {
    console.error("Cleanup failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

clearDemoPurchases();
