const { Router } = require("express");
const Reservation = require("../models/Reservation");
const { requireAuth } = require("../middleware/auth");

const router = Router();
const TOTAL_TABLES = 12;

function toMinutes(timeStr = "00:00") {
  const [h, m] = String(timeStr).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

async function hasConflict({ date, time, tableNumber, excludeId = null }) {
  const sameDay = await Reservation.find({
    date,
    tableNumber: Number(tableNumber),
    status: "Confirmed",
    ...(excludeId ? { _id: { $ne: excludeId } } : {})
  });
  const targetMin = toMinutes(time);
  return sameDay.some((r) => Math.abs(toMinutes(r.time) - targetMin) < 90);
}

// Get all reservations + summary
router.get("/", requireAuth, async (req, res) => {
  try {
    const reservations = await Reservation.find().sort({ date: 1, time: 1, createdAt: -1 });
    const today = new Date().toISOString().slice(0, 10);
    const confirmedTodayTables = new Set(
      reservations.filter((r) => r.date === today && r.status === "Confirmed").map((r) => r.tableNumber)
    );
    const summary = {
      total: reservations.length,
      today: reservations.filter((r) => r.date === today).length,
      confirmed: reservations.filter((r) => r.status === "Confirmed").length,
      pending: reservations.filter((r) => r.status === "Pending").length,
      cancelled: reservations.filter((r) => r.status === "Cancelled").length,
      availableTables: Math.max(0, TOTAL_TABLES - confirmedTodayTables.size)
    };
    res.json({ reservations, summary, totalTables: TOTAL_TABLES });
  } catch {
    res.status(500).json({ message: "Could not load reservations." });
  }
});

// Check table availability for a date & time
router.get("/availability", requireAuth, async (req, res) => {
  try {
    const { date, time, guests = 2 } = req.query;
    if (!date || !time) {
      return res.status(400).json({ message: "Date and time are required." });
    }
    const targetMin = toMinutes(time);
    const sameDay = await Reservation.find({ date, status: "Confirmed" });
    const bookedTables = new Set(
      sameDay.filter((r) => Math.abs(toMinutes(r.time) - targetMin) < 90).map((r) => r.tableNumber)
    );
    const availableTables = [];
    for (let t = 1; t <= TOTAL_TABLES; t++) {
      if (!bookedTables.has(t)) {
        availableTables.push({ tableNumber: t, capacity: t <= 4 ? 2 : t <= 8 ? 4 : 8 });
      }
    }
    res.json({
      availableTables: availableTables.filter((t) => t.capacity >= Number(guests)),
      allAvailable: availableTables,
      bookedTables: [...bookedTables]
    });
  } catch {
    res.status(500).json({ message: "Could not check table availability." });
  }
});

// Get single reservation
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const item = await Reservation.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Reservation not found." });
    res.json({ reservation: item });
  } catch {
    res.status(500).json({ message: "Could not load reservation." });
  }
});

// Create reservation
router.post("/", requireAuth, async (req, res) => {
  try {
    const { customerName, customerPhone, customerEmail, date, time, guests, tableNumber, specialRequests, status } = req.body || {};
    if (!customerName || !customerPhone || !date || !time || !guests || !tableNumber) {
      return res.status(400).json({ message: "Please fill in all required reservation fields." });
    }
    const nextStatus = status || "Pending";
    if (nextStatus === "Confirmed" && (await hasConflict({ date, time, tableNumber }))) {
      return res.status(409).json({ message: `Table ${tableNumber} is already reserved around ${time} on ${date}.` });
    }
    const reservationId = `RES-${Date.now().toString().slice(-6)}`;
    const created = await Reservation.create({
      reservationId,
      customerName,
      customerPhone,
      customerEmail: customerEmail || "",
      date,
      time,
      guests: Number(guests),
      tableNumber: Number(tableNumber),
      specialRequests: specialRequests || "",
      status: nextStatus,
      createdBy: req.user?._id || null
    });
    res.status(201).json({ reservation: created, message: "Reservation created successfully." });
  } catch {
    res.status(500).json({ message: "Could not create reservation." });
  }
});

// Update reservation
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const { date, time, tableNumber, status } = req.body || {};
    if (status === "Confirmed" && (await hasConflict({ date, time, tableNumber, excludeId: req.params.id }))) {
      return res.status(409).json({ message: `Table ${tableNumber} is already reserved around ${time} on ${date}.` });
    }
    const updated = await Reservation.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Reservation not found." });
    res.json({ reservation: updated, message: "Reservation updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update reservation." });
  }
});

// Update reservation status
router.patch("/:id/status", requireAuth, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!["Pending", "Confirmed", "Cancelled", "Completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid reservation status." });
    }
    const existing = await Reservation.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Reservation not found." });
    if (status === "Confirmed" && (await hasConflict({ date: existing.date, time: existing.time, tableNumber: existing.tableNumber, excludeId: existing._id }))) {
      return res.status(409).json({ message: `Table ${existing.tableNumber} is already reserved around ${existing.time} on ${existing.date}.` });
    }
    existing.status = status;
    await existing.save();
    res.json({ reservation: existing, message: `Reservation marked as ${status}.` });
  } catch {
    res.status(500).json({ message: "Could not update status." });
  }
});

// Delete reservation
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const deleted = await Reservation.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Reservation not found." });
    res.json({ message: "Reservation deleted." });
  } catch {
    res.status(500).json({ message: "Could not delete reservation." });
  }
});

module.exports = router;
