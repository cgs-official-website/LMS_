const jwt = require("jsonwebtoken");
const prisma = require("../prisma");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Access denied. Token required.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId) {
      return res.status(403).json({
        message: "Invalid or expired token",
      });
    }

    const activeUser = await prisma.user.findFirst({
      where: {
        id: decoded.userId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!activeUser) {
      return res.status(403).json({
        message: "Your account is inactive or no longer exists.",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(403).json({
        message: "Invalid or expired token",
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      message: "Unable to verify authentication",
    });
  }
};

const authorizeRoles = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.userId) {
        return res.status(401).json({
          message: "User authentication required.",
        });
      }

      const userRoles = await prisma.userRoleAssignment.findMany({
        where: {
          userId: req.user.userId,
        },
        select: {
          role: true,
        },
      });

      const assignedRoles = userRoles.map((item) => item.role);

      req.user.roles = assignedRoles;

      if (!allowedRoles.some((role) => assignedRoles.includes(role))) {
        return res.status(403).json({
          message: "You are not authorized to access this resource.",
          assignedRoles,
          requiredRoles: allowedRoles,
        });
      }

      next();
    } catch (error) {
      console.error("Role authorization error:", error);

      return res.status(500).json({
        message: "Unable to verify user permissions.",
      });
    }
  };
};

// Supports direct imports and destructured imports.
module.exports = authenticateToken;
module.exports.authenticateToken = authenticateToken;
module.exports.authorizeRoles = authorizeRoles;
