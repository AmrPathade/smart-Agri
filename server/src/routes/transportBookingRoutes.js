import express from "express";
import mongoose from "mongoose";

import TransportBooking from "../models/TransportBooking.js";
import Order from "../models/Order.js";

import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Buyer authentication
router.use(requireAuth, requireRole("buyer"));

// GET - Buyer transport bookings
router.get("/", async (req, res) => {
  try {
    const bookings = await TransportBooking.find({
      buyer: req.auth.userId,
    })
      .populate("order")
      .populate("farmer", "name email")
      .populate("transportOwner", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error("Transport bookings fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch transport bookings.",
    });
  }
});

// POST - Create transport booking
router.post("/", async (req, res) => {
  try {
    const {
      orderId,
      pickupAddress,
      deliveryAddress,
      vehicleType,
      estimatedPrice,
    } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !pickupAddress?.trim() ||
      !deliveryAddress?.trim() ||
      estimatedPrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required booking details.",
      });
    }

    const price = Number(estimatedPrice);

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid transport price.",
      });
    }

    // Verify order belongs to this buyer
    const order = await Order.findOne({
      _id: orderId,
      buyer: req.auth.userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Buyer order not found.",
      });
    }

    // Only paid crop orders can request transport
    if (order.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Pay for your crop order before booking transport.",
      });
    }

    // Prevent multiple active bookings for same order
    const existingBooking = await TransportBooking.findOne({
      buyer: req.auth.userId,
      order: order._id,
      bookingStatus: {
        $nin: ["cancelled", "rejected"],
      },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: "Transport is already booked for this order.",
      });
    }

    const booking = await TransportBooking.create({
      buyer: req.auth.userId,
      order: order._id,
      farmer: order.farmer,
      pickupAddress: pickupAddress.trim(),
      deliveryAddress: deliveryAddress.trim(),
      vehicleType: vehicleType || "any",
      quantity: order.quantity,
      quantityUnit: order.quantityUnit || "kg",
      estimatedPrice: price,
    });

    res.status(201).json({
      success: true,
      message: "Transport booking request created successfully.",
      booking,
    });
  } catch (error) {
    console.error("Transport booking creation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create transport booking.",
    });
  }
});

export default router;