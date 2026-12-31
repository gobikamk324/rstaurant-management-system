const { Router } = require("express");
const Role = require("../models/Role");
const User = require("../models/User");
const PermissionAudit = require("../models/PermissionAudit");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = Router();

const MODULES = [
  "Dashboard",
  "User Management",
  "Restaurant Management",
  "Food Management",
  "Order Management",
  "Billing & Payments",
  "Table Reservations",
  "Inventory",
  "Staff Management",
  "Customer Management",
  "Reports & Analytics",
  "Notifications",
  "Activity Logs",
  "System Settings",
  "Profile Management"
];

const ACTIONS = ["View", "Create", "Edit", "Delete", "Approve", "Export", "Manage"];

function fullPerms() {
  const p = {};
  MODULES.forEach((m) => { p[m] = [...ACTIONS]; });
  return p;
}

const DEFAULT_TEMPLATES = [
  {
    roleName: "admin",
    displayName: "Admin",
    description: "Super Administrator with unrestricted access to all modules and operations.",
    isSystemRole: true,
    permissions: fullPerms()
  },
  {
    roleName: "manager",
    displayName: "Manager",
    description: "Manage restaurant operations, orders, food items, reservations, and staff.",
    isSystemRole: true,
    permissions: {
      Dashboard: ["View", "Export"],
      "Restaurant Management": ["View", "Edit", "Manage"],
      "Food Management": ["View", "Create", "Edit", "Delete", "Manage"],
      "Order Management": ["View", "Create", "Edit", "Approve", "Export"],
      "Table Reservations": ["View", "Create", "Edit", "Approve", "Manage"],
      Inventory: ["View", "Create", "Edit"],
      "Staff Management": ["View", "Edit"],
      "Customer Management": ["View", "Edit", "Export"],
      "Reports & Analytics": ["View", "Export"],
      "Profile Management": ["View", "Edit"]
    }
  },
  {
    roleName: "cashier",
    displayName: "Cashier",
    description: "Access POS, billing, customer orders, and table reservations.",
    isSystemRole: true,
    permissions: {
      "Order Management": ["View", "Create", "Edit"],
      "Billing & Payments": ["View", "Create", "Export"],
      "Food Management": ["View"],
      "Table Reservations": ["View", "Create"],
      "Customer Management": ["View", "Create", "Edit"],
      "Profile Management": ["View", "Edit"]
    }
  },
  {
    roleName: "staff",
    displayName: "Staff",
    description: "Kitchen and floor staff for order preparation and table readiness.",
    isSystemRole: true,
    permissions: {
      "Order Management": ["View", "Edit"],
      "Food Management": ["View", "Edit"],
      "Table Reservations": ["View", "Edit"],
      "Profile Management": ["View", "Edit"]
    }
  }
];

async function ensureDefaultRoles() {
  for (const tpl of DEFAULT_TEMPLATES) {
    const exists = await Role.findOne({ roleName: tpl.roleName });
    if (!exists) {
      await Role.create(tpl);
    }
  }
}

// Get all roles + user counts
router.get("/", requireAuth, async (req, res) => {
  try {
    await ensureDefaultRoles();
    const roles = await Role.find().sort({ isSystemRole: -1, createdAt: 1 });
    const users = await User.find({}, "role");
    const counts = users.reduce((acc, u) => {
      const r = (u.role || "staff").toLowerCase();
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});
    res.json({
      roles: roles.map((r) => ({ ...r.toObject(), userCount: counts[r.roleName] || 0 })),
      modules: MODULES,
      actions: ACTIONS
    });
  } catch {
    res.status(500).json({ message: "Could not load roles." });
  }
});

// Create custom role
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { displayName, description, permissions = {}, isActive = true } = req.body || {};
    if (!displayName || !displayName.trim()) {
      return res.status(400).json({ message: "Role name is required." });
    }
    const roleName = displayName.trim().toLowerCase().replace(/\s+/g, "_");
    const exists = await Role.findOne({ roleName });
    if (exists) return res.status(409).json({ message: "Role already exists." });

    const created = await Role.create({
      roleName,
      displayName: displayName.trim(),
      description: description || "",
      permissions,
      isSystemRole: false,
      isActive,
      createdBy: req.user._id
    });

    await PermissionAudit.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: "role",
      targetName: created.displayName,
      module: "All",
      action: "Create Role",
      previousValue: "None",
      newValue: "Created"
    });

    res.status(201).json({ role: created, message: "Custom role created." });
  } catch {
    res.status(500).json({ message: "Could not create role." });
  }
});

// Update role & permissions
router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: "Role not found." });
    if (role.roleName === "admin") {
      return res.status(403).json({ message: "Admin role always retains full system access." });
    }

    const { displayName, description, permissions, isActive } = req.body || {};
    if (displayName) role.displayName = displayName.trim();
    if (description !== undefined) role.description = description;
    if (permissions !== undefined) role.permissions = permissions;
    if (isActive !== undefined) role.isActive = Boolean(isActive);
    await role.save();

    await PermissionAudit.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: "role",
      targetName: role.displayName,
      module: "Permission Matrix",
      action: "Update Permissions",
      previousValue: "Previous Matrix",
      newValue: "Updated Matrix"
    });

    res.json({ role, message: "Role permissions saved." });
  } catch {
    res.status(500).json({ message: "Could not update role." });
  }
});

// Delete unused custom role
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: "Role not found." });
    if (role.isSystemRole) {
      return res.status(403).json({ message: "System roles cannot be deleted." });
    }
    const assignedCount = await User.countDocuments({ role: role.roleName });
    if (assignedCount > 0) {
      return res.status(400).json({ message: "Cannot delete a role currently assigned to users." });
    }
    await Role.findByIdAndDelete(req.params.id);
    res.json({ message: "Custom role deleted." });
  } catch {
    res.status(500).json({ message: "Could not delete role." });
  }
});

// Reset default role templates
router.post("/reset-defaults", requireAuth, requireAdmin, async (req, res) => {
  try {
    for (const tpl of DEFAULT_TEMPLATES) {
      await Role.findOneAndUpdate({ roleName: tpl.roleName }, tpl, { upsert: true });
    }
    await PermissionAudit.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: "role",
      targetName: "System Templates",
      module: "All",
      action: "Reset Defaults",
      previousValue: "Custom",
      newValue: "Default Templates"
    });
    res.json({ message: "Default permission templates restored." });
  } catch {
    res.status(500).json({ message: "Could not reset defaults." });
  }
});

// Update individual user permission overrides
router.put("/users/:userId/overrides", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (String(req.params.userId) === String(req.user._id)) {
      return res.status(403).json({ message: "You cannot modify your own permission overrides." });
    }
    const { additionalPermissions = {}, deniedPermissions = {} } = req.body || {};
    const updated = await User.findByIdAndUpdate(
      req.params.userId,
      { additionalPermissions, deniedPermissions },
      { new: true, select: "name email role additionalPermissions deniedPermissions" }
    );
    if (!updated) return res.status(404).json({ message: "User not found." });

    await PermissionAudit.create({
      adminId: req.user._id,
      adminName: req.user.name,
      targetType: "user",
      targetName: updated.name,
      module: "User Overrides",
      action: "Update Overrides",
      previousValue: "Previous Overrides",
      newValue: "Updated Overrides"
    });

    res.json({ user: updated, message: "User permission overrides saved." });
  } catch {
    res.status(500).json({ message: "Could not update user overrides." });
  }
});

// Get permission audit logs
router.get("/audit-logs", requireAuth, requireAdmin, async (req, res) => {
  try {
    const logs = await PermissionAudit.find().sort({ createdAt: -1 }).limit(50);
    res.json({ logs });
  } catch {
    res.status(500).json({ message: "Could not load audit logs." });
  }
});

module.exports = router;
