// import express from "express";
// import mongoose from "mongoose";
// import TransportBooking from "../models/TransportBooking.js";
// import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

// const router = express.Router();

// router.use(requireAuth, requireRole("transport"));

// // GET - Active trips
// router.get("/", async (req, res) => {
//   try {
//     // const ownerId = req.user?._id || req.user?.id;
//     const ownerId = req.auth?.userId;

//     if (!ownerId) {
//       return res.status(401).json({ message: "Transport owner not authenticated" });
//     }

//     const trips = await TransportBooking.find({
//       transportOwner: ownerId,
//       status: { $in: ["accepted", "picked-up", "in-transit"] },
//     })
//       .populate("buyer", "name email phone")
//       .populate("vehicle")
//       .sort({ createdAt: -1 });

//     res.status(200).json({ success: true, trips });
//   } catch (error) {
//     console.error("Active trips error:", error);
//     res.status(500).json({ message: error.message });
//   }
// });

// // PATCH - Update trip status
// router.patch("/:id/status", async (req, res) => {
//   try {
//     // const ownerId = req.user?._id || req.user?.id;
//     const ownerId = req.auth?.userId;

//     if (!ownerId) {
//       return res.status(401).json({ message: "Transport owner not authenticated" });
//     }

//     const { status } = req.body;
//     const allowedStatuses = ["picked-up", "in-transit", "delivered"];

//     if (!allowedStatuses.includes(status)) {
//       return res.status(400).json({ message: "Invalid trip status" });
//     }

//     if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
//       return res.status(400).json({ message: "Invalid booking ID" });
//     }

//     const booking = await TransportBooking.findOne({
//       _id: req.params.id,
//       transportOwner: ownerId,
//       status: { $in: ["accepted", "picked-up", "in-transit"] },
//     });

//     if (!booking) {
//       return res.status(404).json({ message: "Active booking not found" });
//     }

//     booking.status = status;
//     await booking.save();

//     res.status(200).json({
//       success: true,
//       message: "Trip status updated successfully",
//       booking,
//     });
//   } catch (error) {
//     console.error("Trip status update error:", error);
//     res.status(500).json({ message: error.message });
//   }
// });

// export default router;

import express from "express";
import mongoose from "mongoose";
import TransportBooking from "../models/TransportBooking.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("transport"));

// GET - Active Trips
router.get("/", async (req, res) => {
  try {
    const ownerId = req.auth?.userId;

    if (!ownerId) {
      return res.status(401).json({
        message: "Transport owner not authenticated",
      });
    }

    const trips = await TransportBooking.find({
      transportOwner: ownerId,
      bookingStatus: {
        $in: ["accepted", "pickup", "in-transit"],
      },
    })
      .populate("buyer", "name email phone")
      .populate("farmer", "name email phone")
      .populate("order")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      trips,
    });
  } catch (error) {
    console.error("Active trips error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
});

// PATCH - Update trip status
router.patch("/:id/status", async (req, res) => {
  try {
    const ownerId = req.auth?.userId;
    const { status } = req.body;

    if (!ownerId) {
      return res.status(401).json({
        message: "Transport owner not authenticated",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const booking = await TransportBooking.findOne({
      _id: req.params.id,
      transportOwner: ownerId,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    const transitions = {
      accepted: ["pickup"],
      pickup: ["in-transit"],
      "in-transit": ["delivered"],
    };

    const allowedNextStatuses = transitions[booking.bookingStatus] || [];

    if (!allowedNextStatuses.includes(status)) {
      return res.status(400).json({
        message: `Cannot change ${booking.bookingStatus} to ${status}`,
      });
    }

    booking.bookingStatus = status;
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Trip status updated successfully",
      booking,
    });
  } catch (error) {
    console.error("Trip status update error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
});

export default router;