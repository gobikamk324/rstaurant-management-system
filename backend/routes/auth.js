
const { Router } = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

const User = require("../models/User");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SECURE === "true" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    avatar: user.avatar || "",
    role: user.role,
    isActive: user.isActive,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt
  };
}

function setSession(res, user) {
  const token = jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.cookie("token", token, cookieOptions);
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (name.trim().length > 80) {
      return res.status(400).json({
        message: "Name must be 80 characters or fewer."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Enter a valid email address."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    if (await User.exists({ email: email.toLowerCase().trim() })) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 12)
    });

    setSession(res, user);

    res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    res.status(500).json({ message: "Could not create account." });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const email = req.body.email?.toLowerCase().trim();

    const user = await User.findOne({ email }).select("+password");

    if (
      !user ||
      !user.isActive ||
      !(await bcrypt.compare(req.body.password || "", user.password))
    ) {
      return res.status(401).json({
        message: "Email or password is incorrect."
      });
    }

    user.lastLogin = new Date();
    await user.save();

    setSession(res, user);

    res.json({ user: publicUser(user) });
  } catch {
    res.status(500).json({ message: "Could not sign in." });
  }
});

// LOGOUT
router.post("/logout", (_req, res) => {
  res.clearCookie("token", {
    ...cookieOptions,
    maxAge: undefined
  });

  res.json({ message: "Signed out." });
});

// CURRENT USER
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// FORGOT PASSWORD
router.post("/forgot-password", async (req, res) => {
  const generic = {
    message:
      "If an account exists for that email, password reset instructions have been sent."
  };

  try {
    const user = await User.findOne({
      email: req.body.email?.toLowerCase().trim()
    });

    if (!user) return res.json(generic);

    const rawToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.resetPasswordExpires = new Date(
      Date.now() + 30 * 60 * 1000
    );

    await user.save();

    const resetUrl =
      `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

    if (
      process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
    ) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: "Reset your password",
        text: `Use this link within 30 minutes to reset your password: ${resetUrl}`,
        html: `<p>Use the link below within 30 minutes to reset your password.</p>
               <p><a href="${resetUrl}">Reset password</a></p>`
      });
    } else if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n[DEV ONLY] Password reset link for ${user.email}: ${resetUrl}\n`
      );
    } else {
      console.error(
        "SMTP is not configured; password reset email was not sent."
      );
    }

    res.json(generic);
  } catch {
    res.status(500).json({
      message: "Could not process password reset."
    });
  }
});

// RESET PASSWORD
router.post("/reset-password/:token", async (req, res) => {
  try {
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return res.status(400).json({
        message: "This reset link is invalid or has expired."
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    res.json({
      message: "Password updated. You can now sign in."
    });
  } catch {
    res.status(500).json({
      message: "Could not reset password."
    });
  }
});

// ADMIN: GET ALL USERS
router.get("/users", requireAuth, requireAdmin, async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });

  res.json({
    users: users.map(publicUser)
  });
});

// ADMIN: UPDATE USER ROLE
router.patch("/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  if (!["user", "admin"].includes(req.body.role)) {
    return res.status(400).json({
      message: "Role must be user or admin."
    });
  }

  if (
    req.params.id === req.user.id &&
    req.body.role !== "admin"
  ) {
    return res.status(400).json({
      message: "You cannot remove your own admin role."
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role: req.body.role },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({
      message: "User not found."
    });
  }

  res.json({ user: publicUser(user) });
});

// UPDATE PROFILE (name & phone)
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : req.user.phone;

    if (!name) {
      return res.status(400).json({ message: "Full name is required." });
    }
    if (name.length > 80) {
      return res.status(400).json({ message: "Name must be 80 characters or fewer." });
    }
    if (phone && phone.length > 30) {
      return res.status(400).json({ message: "Phone number is too long." });
    }

    req.user.name = name;
    req.user.phone = phone;
    await req.user.save();

    res.json({ user: publicUser(req.user), message: "Profile updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update profile." });
  }
});

// UPLOAD PROFILE AVATAR
router.post("/avatar", requireAuth, upload.single("avatar"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please select an image file." });
    }
    req.user.avatar = `/uploads/${req.file.filename}`;
    await req.user.save();
    res.json({ user: publicUser(req.user), message: "Profile photo updated." });
  } catch {
    res.status(500).json({ message: "Could not upload profile photo." });
  }
});

// CHANGE PASSWORD
router.put("/password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters." });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ message: "Password updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update password." });
  }
});

// Admin: list all users for role management
router.get("/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({}, "name email role isActive lastLogin createdAt").sort({ createdAt: -1 });
    res.json({ users });
  } catch {
    res.status(500).json({ message: "Could not load users." });
  }
});

// Admin: update a user's role
router.patch("/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { role } = req.body || {};
    const allowed = ["admin", "manager", "staff", "cashier", "user"];
    if (!allowed.includes(role)) {
      return res.status(400).json({ message: "Invalid role specified." });
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, select: "name email role isActive lastLogin" }
    );
    if (!updated) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json({ user: updated, message: "Role updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update user role." });
  }
});

// Admin: create a new staff/manager/cashier/admin user
router.post("/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role = "staff", assignedRestaurant = null } = req.body || {};
    if (!name || !email || !password || password.length < 8) {
      return res.status(400).json({ message: "Name, email, and password (min 8 chars) are required." });
    }
    const allowed = ["admin", "manager", "staff", "cashier"];
    if (!allowed.includes(role)) {
      return res.status(400).json({ message: "Invalid role." });
    }
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    const hash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hash,
      role,
      assignedRestaurant: assignedRestaurant || null,
    });
    res.status(201).json({
      user: { _id: created._id, name: created.name, email: created.email, role: created.role, isActive: created.isActive },
      message: `${role} account created successfully.`,
    });
  } catch {
    res.status(500).json({ message: "Could not create user." });
  }
});

// Admin: activate/deactivate user
router.patch("/users/:id/status", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot deactivate your own account." });
    }
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(req.body?.isActive) },
      { new: true, select: "name email role isActive lastLogin" }
    );
    if (!updated) return res.status(404).json({ message: "User not found." });
    res.json({ user: updated, message: `Account ${updated.isActive ? "activated" : "deactivated"}.` });
  } catch {
    res.status(500).json({ message: "Could not update user status." });
  }
});

// Admin: delete user
router.delete("/users/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "You cannot delete your own account." });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found." });
    res.json({ message: "User account deleted." });
  } catch {
    res.status(500).json({ message: "Could not delete user." });
  }
});

module.exports = router;
