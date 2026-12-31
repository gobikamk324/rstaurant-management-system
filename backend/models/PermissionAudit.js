const mongoose = require("mongoose");

const permissionAuditSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    adminName: {
      type: String,
      required: true
    },
    targetType: {
      type: String,
      enum: ["role", "user"],
      required: true
    },
    targetName: {
      type: String,
      required: true
    },
    module: {
      type: String,
      required: true
    },
    action: {
      type: String,
      required: true
    },
    previousValue: {
      type: String,
      default: ""
    },
    newValue: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PermissionAudit", permissionAuditSchema);
