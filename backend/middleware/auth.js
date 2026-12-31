
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Role = require("../models/Role");

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        message: "Please sign in to continue."
      });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(payload.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Account unavailable."
      });
    }

    req.user = user;
    next();
  } catch (error) {
    res.clearCookie("token");

    return res.status(401).json({
      message: "Your session has expired. Please sign in again."
    });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Administrator access required."
    });
  }

  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to perform this action."
      });
    }
    next();
  };
}

function requirePermission(moduleName, action) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.isActive) {
        return res.status(401).json({ message: "Account unavailable." });
      }
      if (req.user.role === "admin") return next();

      const denied = req.user.deniedPermissions?.[moduleName] || [];
      if (denied.includes(action)) {
        return res.status(403).json({ message: `Access denied: ${moduleName}.${action} is restricted.` });
      }

      const added = req.user.additionalPermissions?.[moduleName] || [];
      if (added.includes(action)) return next();

      const roleDoc = await Role.findOne({ roleName: req.user.role, isActive: true });
      const rolePerms = roleDoc?.permissions?.[moduleName] || [];
      if (rolePerms.includes(action)) return next();

      return res.status(403).json({ message: `Access denied: missing ${moduleName}.${action} permission.` });
    } catch {
      return res.status(500).json({ message: "Permission check failed." });
    }
  };
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireRole,
  requirePermission
};
