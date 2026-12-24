
const express = require("express");
const router = express.Router();
const PDFDocument = require("pdfkit");

const prisma = require("../prisma");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// PUBLIC: Verify certificate using verification code
// This route must remain before protected routes.
router.get("/verify/:verificationCode", async (req, res) => {
  try {
    const { verificationCode } = req.params;

    const certificate = await prisma.certificate.findUnique({
      where: { verificationCode },
      select: {
        certificateNumber: true,
        verificationCode: true,
        recipientName: true,
        courseTitle: true,
        examinationTitle: true,
        type: true,
        status: true,
        issuedAt: true,
        revokedAt: true,
        revocationReason: true,
      },
    });

    if (!certificate) {
      return res.status(404).json({
        valid: false,
        message: "Certificate not found. Please check the verification code.",
      });
    }

    if (certificate.status !== "ACTIVE") {
      return res.status(200).json({
        valid: false,
        message: "This certificate has been revoked.",
        certificate: {
          certificateNumber: certificate.certificateNumber,
          status: certificate.status,
          revokedAt: certificate.revokedAt,
          revocationReason: certificate.revocationReason,
        },
      });
    }

    return res.status(200).json({
      valid: true,
      message: "Certificate is valid.",
      certificate: {
        certificateNumber: certificate.certificateNumber,
        recipientName: certificate.recipientName,
        courseTitle: certificate.courseTitle,
        examinationTitle: certificate.examinationTitle,
        type: certificate.type,
        issuedAt: certificate.issuedAt,
        status: certificate.status,
      },
    });
  } catch (error) {
    console.error("Certificate verification error:", error);

    return res.status(500).json({
      valid: false,
      message: "Unable to verify certificate.",
    });
  }
});

// Protect all remaining routes.
router.use(authenticateToken, authorizeRoles("LEARNER"));

// GET learner certificates
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;

    const certificates = await prisma.certificate.findMany({
      where: {
        userId,
        organisationId: null,
        OR: [
          {
            courseId: { not: null },
            course: {
              is: { organisationId: null },
            },
          },
          {
            examinationId: { not: null },
            examination: {
              is: {
                course: {
                  is: { organisationId: null },
                },
              },
            },
          },
        ],
      },
      include: {
        course: {
          select: { title: true },
        },
        examination: {
          select: { title: true },
        },
      },
      orderBy: { issuedAt: "desc" },
    });

    return res.status(200).json({
      message: "Certificates fetched successfully",
      certificates,
    });
  } catch (error) {
    console.error("Learner certificates error:", error);

    return res.status(500).json({
      message: "Unable to fetch certificates",
    });
  }
});

// DOWNLOAD CERTIFICATE PDF
router.get("/:certificateId/download", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { certificateId } = req.params;

    const certificate = await prisma.certificate.findFirst({
      where: {
        id: certificateId,
        userId,
        organisationId: null,
        OR: [
          {
            courseId: { not: null },
            course: {
              is: { organisationId: null },
            },
          },
          {
            examinationId: { not: null },
            examination: {
              is: {
                course: {
                  is: { organisationId: null },
                },
              },
            },
          },
        ],
      },
      include: {
        course: {
          select: { title: true },
        },
        examination: {
          select: { title: true },
        },
      },
    });

    if (!certificate) {
      return res.status(404).json({
        message: "Certificate not found.",
      });
    }

    if (certificate.status !== "ACTIVE") {
      return res.status(403).json({
        message: "Revoked certificates cannot be downloaded.",
      });
    }

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 45,
    });

    const filename = `NEXORA-Certificate-${certificate.certificateNumber}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    doc.pipe(res);

    doc.lineWidth(5).strokeColor("#493347").rect(25, 25, 792, 545).stroke();
    doc.lineWidth(1.5).strokeColor("#C9825B").rect(38, 38, 766, 519).stroke();

    doc.fillColor("#493347").fontSize(32).font("Helvetica-Bold")
      .text("NEXORA", 0, 85, { align: "center" });

    doc.fillColor("#C9825B").fontSize(13).font("Helvetica")
      .text("LEARNING MANAGEMENT SYSTEM", {
        align: "center",
        characterSpacing: 2,
      });

    doc.moveDown(2);

    doc.fillColor("#493347").fontSize(29).font("Helvetica-Bold")
      .text("CERTIFICATE OF ACHIEVEMENT", { align: "center" });

    doc.moveDown(1.5);

    doc.fillColor("#5F535C").fontSize(15).font("Helvetica")
      .text("This certificate is proudly presented to", { align: "center" });

    doc.moveDown(0.8);

    doc.fillColor("#302333").fontSize(27).font("Helvetica-Bold")
      .text(certificate.recipientName, { align: "center" });

    doc.moveDown(1);

    const achievement =
      certificate.courseTitle ||
      certificate.course?.title ||
      certificate.examinationTitle ||
      certificate.examination?.title ||
      "Learning Achievement";

    doc.fillColor("#5F535C").fontSize(15).font("Helvetica")
      .text("For successfully earning the achievement in", {
        align: "center",
      });

    doc.moveDown(0.5);

    doc.fillColor("#493347").fontSize(21).font("Helvetica-Bold")
      .text(achievement, { align: "center" });

    doc.moveDown(2);

    doc.fillColor("#302333").fontSize(11).font("Helvetica")
      .text(`Certificate Number: ${certificate.certificateNumber}`, 75, 440);

    doc.text(
      `Issued Date: ${new Date(certificate.issuedAt).toLocaleDateString("en-IN")}`,
      75,
      460
    );

    doc.text(`Verification Code: ${certificate.verificationCode}`, 75, 480);

    doc.fillColor("#C9825B").fontSize(10)
      .text("Verify this certificate at: NEXORA Certificate Verification", {
        align: "center",
        width: 692,
        x: 75,
        y: 525,
      });

    doc.end();
  } catch (error) {
    console.error("Certificate PDF download error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        message: "Unable to generate certificate PDF.",
      });
    }
  }
});

module.exports = router;
