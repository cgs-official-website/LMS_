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


module.exports = { register, login };
