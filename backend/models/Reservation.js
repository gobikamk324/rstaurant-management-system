const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema(
  {
    reservationId: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },
    date: {
      type: String,
      required: true
    },
    time: {
      type: String,
      required: true
    },
    guests: {
      type: Number,
      required: true,
      min: 1,
      max: 30
    },
    tableNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 50
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled", "Completed"],
      default: "Pending"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Reservation", reservationSchema);
