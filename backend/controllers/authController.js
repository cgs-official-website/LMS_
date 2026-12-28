const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const bcrypt = require("bcryptjs");

// Register a new user
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
const role = "LEARNER";

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }


    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        roles: {
          create: [{ role }],
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        roles: {
          select: {
            role: true,
          },
        },
      },
    });

    return res.status(201).json({
      message: "Registration successful",
      user,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Registration failed",
    });
  }
}

const login = async (req, res) => {
  try {
    const { email, identifier, password } = req.body;

const loginIdentifier = (identifier || email || "").trim();

if (!loginIdentifier || !password) {
  return res.status(400).json({
    message: "Login ID and password are required",
  });
}

const isEmail = loginIdentifier.includes("@");

const normalizedIdentifier = isEmail
  ? loginIdentifier.toLowerCase()
  : loginIdentifier.toUpperCase();

  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: normalizedIdentifier }
      : { studentRegistrationNumber: normalizedIdentifier },
    include: {
      roles: {
        select: {
          role: true,
        },
      },
    },
  });

    if (
      !user ||
      !user.isActive ||
      !user.isActivated ||
      !user.password
    ) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        roles: user.roles.map((item) => item.role),
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
};

// Change learner password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "All password fields are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New password and confirm password do not match",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      message: "Unable to change password",
    });
  }
};
// Get learner account details
const getAccountDetails = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error("Get account error:", error);
    return res.status(500).json({
      message: "Unable to fetch account details",
    });
  }
};

// Update learner account details
const updateAccountDetails = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.id !== userId) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: name.trim(),
        email: normalizedEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return res.status(200).json({
      message: "Account details updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update account error:", error);
    return res.status(500).json({
      message: "Unable to update account details",
    });
  }
};
module.exports = {
  register,
  login,
  changePassword,
  getAccountDetails,
  updateAccountDetails,
};