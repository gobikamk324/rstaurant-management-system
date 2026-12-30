const { Router } = require("express");
const Order = require("../models/Order");
const Customer = require("../models/Customer");
const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const { requireAuth } = require("../middleware/auth");

const router = Router();
router.use(requireAuth);

async function nextOrderId() {
  const count = await Order.countDocuments();
  let num = count + 1;
  while (await Order.exists({ orderId: `ORD-${String(num).padStart(3, "0")}` })) {
    num += 1;
  }
  return `ORD-${String(num).padStart(3, "0")}`;
}

// GET all orders + KPI counts
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && ["Pending", "Preparing", "Completed", "Cancelled"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    if (req.query.dateFrom || req.query.dateTo) {
      filter.createdAt = {};
      if (req.query.dateFrom) filter.createdAt.$gte = new Date(req.query.dateFrom);
      if (req.query.dateTo) {
        const end = new Date(req.query.dateTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(filter)
      .populate("customer", "customerId name phone email")
      .populate("restaurant", "name address")
      .sort({ createdAt: -1 })
      .lean();

    const allOrders = await Order.find({}, "status").lean();
    const summary = {
      total: allOrders.length,
      pending: allOrders.filter((o) => o.status === "Pending").length,
      preparing: allOrders.filter((o) => o.status === "Preparing").length,
      completed: allOrders.filter((o) => o.status === "Completed").length,
      cancelled: allOrders.filter((o) => o.status === "Cancelled").length
    };

    res.json({ orders, summary });
  } catch {
    res.status(500).json({ message: "Could not load orders." });
  }
});

// GET single order details
router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "customerId name phone email address status")
      .populate("restaurant", "name address phone")
      .populate("items.food", "name category imageUrl")
      .lean();

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    res.json({ order });
  } catch {
    res.status(500).json({ message: "Could not load order details." });
  }
});

// CREATE order
router.post("/", async (req, res) => {
  try {
    const { customerId, restaurantId, items, taxRate = 5, additionalCharges = 0, notes = "" } = req.body;

    if (!customerId || !restaurantId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Customer, restaurant, and at least one food item are required." });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: "Selected customer not found." });

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) return res.status(404).json({ message: "Selected restaurant not found." });

    const foodIds = items.map((i) => i.foodId);
    const foods = await Food.find({ _id: { $in: foodIds } }).lean();
    const foodMap = new Map(foods.map((f) => [String(f._id), f]));

    const orderItems = [];
    let subtotal = 0;

    for (const entry of items) {
      const food = foodMap.get(String(entry.foodId));
      const qty = Math.max(1, Number(entry.quantity || 1));
      if (!food) continue;
      const lineTotal = Number(food.price) * qty;
      subtotal += lineTotal;
      orderItems.push({
        food: food._id,
        name: food.name,
        price: Number(food.price),
        quantity: qty,
        subtotal: lineTotal
      });
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ message: "No valid food items selected." });
    }

    const tax = Math.round((subtotal * Number(taxRate)) / 100);
    const extra = Math.max(0, Number(additionalCharges) || 0);
    const totalAmount = subtotal + tax + extra;
    const orderId = await nextOrderId();

    const order = await Order.create({
      orderId,
      customer: customer._id,
      restaurant: restaurant._id,
      items: orderItems,
      subtotal,
      tax,
      additionalCharges: extra,
      totalAmount,
      paymentStatus: "unpaid",
      status: "Pending",
      notes: notes.trim(),
      statusHistory: [
        { status: "Order Created", note: "Customer order is registered.", changedAt: new Date() },
        { status: "Pending", note: "Waiting for restaurant confirmation.", changedAt: new Date() }
      ]
    });

    const populated = await Order.findById(order._id)
      .populate("customer", "customerId name phone email")
      .populate("restaurant", "name address")
      .lean();

    res.status(201).json({ order: populated, message: `Order ${orderId} created successfully.` });
  } catch {
    res.status(500).json({ message: "Could not create order." });
  }
});

// UPDATE order status or payment status
router.patch("/:id/status", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const { status, paymentStatus, note } = req.body;

    if (status && ["Pending", "Preparing", "Completed", "Cancelled"].includes(status)) {
      if (order.status !== status) {
        order.status = status;
        const defaultNotes = {
          Pending: "Waiting for restaurant confirmation.",
          Preparing: "Restaurant is preparing food.",
          Completed: "Order has been fulfilled.",
          Cancelled: "Order was cancelled."
        };
        order.statusHistory.push({
          status,
          note: note?.trim() || defaultNotes[status],
          changedAt: new Date()
        });
      }
    }

    if (paymentStatus && ["unpaid", "paid", "refunded"].includes(paymentStatus)) {
      order.paymentStatus = paymentStatus;
    }

    await order.save();

    const populated = await Order.findById(order._id)
      .populate("customer", "customerId name phone email address status")
      .populate("restaurant", "name address phone")
      .populate("items.food", "name category imageUrl")
      .lean();

    res.json({ order: populated, message: "Order updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update order." });
  }
});

module.exports = router;
