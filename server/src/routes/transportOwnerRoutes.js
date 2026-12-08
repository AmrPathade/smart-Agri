
import express from "express";
import mongoose from "mongoose";

import TransportBooking from "../models/TransportBooking.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("transport"));

// GET - Available requests + owner's assigned requests
router.get("/requests", async (req, res) => {
  try {
    const ownerId = req.auth.userId;

    const requests = await TransportBooking.find({
      $or: [
        {
          bookingStatus: "requested",
          transportOwner: null,
        },
        {
          transportOwner: ownerId,
        },
      ],
    })
      .populate("buyer", "name email")
      .populate("farmer", "name email")
      .populate("order")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      requests,
    });
  } catch (error) {
    console.error("Transport requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load transport requests.",
    });
  }
});

// GET - Single booking details
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid booking ID.",
      });
    }

    const booking = await TransportBooking.findById(req.params.id)
      .populate("buyer", "name email")
      .populate("farmer", "name email")
      .populate("order")
      .populate("transportOwner", "name email");

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    const isAvailable =
      booking.bookingStatus === "requested" &&
      !booking.transportOwner;

    const isOwner =
      booking.transportOwner &&
      booking.transportOwner._id.toString() ===
        req.auth.userId.toString();

    if (!isAvailable && !isOwner) {
      return res.status(403).json({
        message: "You cannot access this booking.",
      });
    }

    return res.json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error("Transport booking detail error:", error);

    return res.status(500).json({
      message: "Failed to load booking details.",
    });
  }
});

// POST - Accept booking
router.post("/:id/accept", async (req, res) => {
  try {
    const booking = await TransportBooking.findOneAndUpdate(
      {
        _id: req.params.id,
        bookingStatus: "requested",
        transportOwner: null,
      },
      {
        $set: {
          transportOwner: req.auth.userId,
          bookingStatus: "accepted",
        },
      },
      { new: true }
    )
      .populate("buyer", "name email")
      .populate("farmer", "name email")
      .populate("order");

    if (!booking) {
      return res.status(409).json({
        message: "Request unavailable or already accepted.",
      });
    }

    return res.json({
      success: true,
      message: "Transport request accepted.",
      booking,
    });
  } catch (error) {
    console.error("Accept request error:", error);

    return res.status(500).json({
      message: "Failed to accept request.",
    });
  }
});

// POST - Reject available request
router.post("/:id/reject", async (req, res) => {
  try {
    const booking = await TransportBooking.findOneAndUpdate(
      {
        _id: req.params.id,
        bookingStatus: "requested",
        transportOwner: null,
      },
      {
        $set: {
          bookingStatus: "rejected",
        },
      },
      { new: true }
    );

    if (!booking) {
      return res.status(409).json({
        message: "Request unavailable.",
      });
    }

    return res.json({
      success: true,
      message: "Request rejected.",
    });
  } catch (error) {
    console.error("Reject request error:", error);

    return res.status(500).json({
      message: "Failed to reject request.",
    });
  }
});

// POST - Update trip status
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "pickup",
      "in-transit",
      "delivered",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid trip status.",
      });
    }

    const booking = await TransportBooking.findOne({
      _id: req.params.id,
      transportOwner: req.auth.userId,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Your booking not found.",
      });
    }

    const transitions = {
      accepted: ["pickup"],
      pickup: ["in-transit"],
      "in-transit": ["delivered"],
    };

    if (!transitions[booking.bookingStatus]?.includes(status)) {
      return res.status(400).json({
        message: `Cannot change ${booking.bookingStatus} to ${status}.`,
      });
    }

    booking.bookingStatus = status;

    await booking.save();

    return res.json({
      success: true,
      message: "Trip status updated.",
      booking,
    });
  } catch (error) {
    console.error("Trip status error:", error);

    return res.status(500).json({
      message: "Failed to update trip status.",
    });
  }
});

export default router;
