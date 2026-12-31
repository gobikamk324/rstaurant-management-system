


const mongoose = require("mongoose");
const { getAuthConnection } = require("../config/authConnection");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["admin", "manager", "staff", "cashier", "user"],
      default: "staff"
    },

    assignedRestaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      default: null
    },

    additionalPermissions: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    deniedPermissions: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    isActive: {
      type: Boolean,
      default: true
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ""
    },

    avatar: {
      type: String,
      default: ""
    },

    lastLogin: {
      type: Date,
      default: null
    },

    resetPasswordToken: {
      type: String,
      select: false
    },

    resetPasswordExpires: {
      type: Date,
      select: false
    }
  },
  { timestamps: true }
);

const connection = getAuthConnection();

const User =
  connection.models.User ||
  connection.model("User", userSchema);

module.exports = User;
