const { Router } = require("express");
const Customer = require("../models/Customer");
const Order = require("../models/Order");
const { requireAuth } = require("../middleware/auth");

const router = Router();
router.use(requireAuth);

async function nextCustomerId() {
  const count = await Customer.countDocuments();
  let num = count + 1;
  while (await Customer.exists({ customerId: `CUS-${String(num).padStart(3, "0")}` })) {
    num += 1;
  }
  return `CUS-${String(num).padStart(3, "0")}`;
}

// GET all customers + computed stats
router.get("/", async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 }).lean();
    const orderAgg = await Order.aggregate([
      {
        $group: {
          _id: "$customer",
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: "$totalAmount" },
          lastOrderDate: { $max: "$createdAt" }
        }
      }
    ]);

    const statsMap = new Map(
      orderAgg.map((item) => [String(item._id), item])
    );

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const enriched = customers.map((c) => {
      const s = statsMap.get(String(c._id)) || {
        totalOrders: 0,
        totalSpent: 0,
        lastOrderDate: null
      };
      return {
        ...c,
        totalOrders: s.totalOrders,
        totalSpent: s.totalSpent,
        lastOrderDate: s.lastOrderDate
      };
    });

    const summary = {
      totalCustomers: enriched.length,
      newCustomers: enriched.filter((c) => new Date(c.createdAt) >= thirtyDaysAgo).length,
      repeatCustomers: enriched.filter((c) => c.totalOrders >= 2).length,
      activeCustomers: enriched.filter((c) => c.status === "active").length
    };

    res.json({ customers: enriched, summary });
  } catch (error) {
    res.status(500).json({ message: "Could not load customers." });
  }
});

// GET single customer with order history & favourite items
router.get("/:id", async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id).lean();
    if (!customer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    const orders = await Order.find({ customer: customer._id })
      .populate("restaurant", "name")
      .sort({ createdAt: -1 })
      .lean();

    const itemCounts = new Map();
    let totalSpent = 0;

    for (const order of orders) {
      totalSpent += order.totalAmount || 0;
      for (const item of order.items || []) {
        const key = item.name;
        const prev = itemCounts.get(key) || { name: key, quantity: 0, spent: 0 };
        prev.quantity += item.quantity;
        prev.spent += item.subtotal;
        itemCounts.set(key, prev);
      }
    }

    const favouriteItems = Array.from(itemCounts.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    res.json({
      customer: {
        ...customer,
        totalOrders: orders.length,
        totalSpent,
        lastOrderDate: orders[0]?.createdAt || null
      },
      orders,
      favouriteItems
    });
  } catch {
    res.status(500).json({ message: "Could not load customer details." });
  }
});

// CREATE customer
router.post("/", async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const phone = req.body.phone?.trim();
    const email = req.body.email?.trim().toLowerCase() || "";
    const address = req.body.address?.trim() || "";
    const status = req.body.status === "inactive" ? "inactive" : "active";

    if (!name || !phone) {
      return res.status(400).json({ message: "Customer name and phone number are required." });
    }

    const customerId = await nextCustomerId();
    const customer = await Customer.create({
      customerId,
      name,
      phone,
      email,
      address,
      status
    });

    res.status(201).json({ customer, message: "Customer added successfully." });
  } catch {
    res.status(500).json({ message: "Could not create customer." });
  }
});

// UPDATE customer
router.put("/:id", async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const phone = req.body.phone?.trim();
    if (!name || !phone) {
      return res.status(400).json({ message: "Customer name and phone number are required." });
    }

    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      {
        name,
        phone,
        email: req.body.email?.trim().toLowerCase() || "",
        address: req.body.address?.trim() || "",
        status: req.body.status === "inactive" ? "inactive" : "active"
      },
      { new: true }
    );

    if (!customer) {
      return res.status(404).json({ message: "Customer not found." });
    }

    res.json({ customer, message: "Customer updated successfully." });
  } catch {
    res.status(500).json({ message: "Could not update customer." });
  }
});

module.exports = router;
