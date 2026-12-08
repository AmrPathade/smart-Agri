import express from "express";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Farmer authentication
router.use(requireAuth, requireRole("farmer"));

// GET - Fetch farmer's orders
router.get("/", async (req, res) => {
  try {
    const farmerId = req.auth.userId;

    const orders = await Order.find({ farmer: farmerId })
      .populate("buyer")
      .populate("listing")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("FETCH FARMER ORDERS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
});

// PATCH - Accept or reject order
router.patch("/:id/respond", async (req, res) => {
  try {
    const farmerId = req.auth.userId;
    const { action } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    if (!["accept", "reject"].includes(action)) {
      return res.status(400).json({
        message: "Action must be accept or reject",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      farmer: farmerId,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (order.orderStatus !== "pending") {
      return res.status(400).json({
        message: "Only pending orders can be accepted or rejected",
      });
    }

    order.orderStatus =
      action === "accept" ? "accepted" : "rejected";

    await order.save();

    res.json({
      message:
        action === "accept"
          ? "Order accepted successfully"
          : "Order rejected successfully",
      order,
    });
  } catch (error) {
    console.error("ORDER RESPONSE ERROR:", error);

    res.status(500).json({
      message: "Failed to respond to order",
      error: error.message,
    });
  }
});

// PATCH - Update order progress
router.patch("/:id/status", async (req, res) => {
  try {
    const farmerId = req.auth.userId;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const allowedTransitions = {
      accepted: ["ready"],
      ready: ["shipped", "delivered"],
      shipped: ["delivered"],
      delivered: ["completed"],
    };

    const order = await Order.findOne({
      _id: req.params.id,
      farmer: farmerId,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    const allowedNextStatuses =
      allowedTransitions[order.orderStatus] || [];

    if (!allowedNextStatuses.includes(status)) {
      return res.status(400).json({
        message: `Cannot change ${order.orderStatus} to ${status}`,
      });
    }

    order.orderStatus = status;

    await order.save();

    res.json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("ORDER STATUS ERROR:", error);

    res.status(500).json({
      message: "Failed to update order status",
      error: error.message,
    });
  }
});

export default router;