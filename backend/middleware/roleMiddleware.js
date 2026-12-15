
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const prisma = require("../prisma");

    prisma.userRoleAssignment
      .findMany({
        where: { userId: req.user.userId },
        select: { role: true },
      })
      .then((assignments) => {
        const userRoles = assignments.map((item) => item.role);

        const hasPermission = allowedRoles.some((role) =>
          userRoles.includes(role)
        );

        if (!hasPermission) {
          return res.status(403).json({
            message: "You do not have permission to access this resource",
          });
        }

        req.user.roles = userRoles;
        next();
      })
      .catch((error) => {
        console.error("Role authorization error:", error);
        res.status(500).json({
          message: "Unable to verify user permissions",
        });
      });
  };
};

module.exports = authorizeRoles;
