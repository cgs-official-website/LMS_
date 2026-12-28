const prisma = require("../prisma");

const auditedTransaction = (req, action, resourceType, mutate) => prisma.$transaction(async (transaction) => {
  const { result, before, after, organisationId, resourceId } = await mutate(transaction);

  await transaction.auditLog.create({
    data: {
      actorId: req.user.userId,
      action,
      resourceType,
      resourceId: resourceId || result?.id || null,
      before,
      after,
      organisationId: organisationId || null,
      ipAddress: req.ip,
    },
  });

  return result;
});

module.exports = { auditedTransaction };
