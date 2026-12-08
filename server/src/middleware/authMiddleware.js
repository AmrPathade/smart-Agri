// import express from "express";
// import mongoose from "mongoose";
// import TransportBooking from "../models/TransportBooking.js";
// import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

// const router = express.Router();

// router.use(requireAuth, requireRole("transport"));

// // GET - Active trips
// router.get("/", async (req, res) => {
//   try {
//     const ownerId = req.auth.userId;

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
//     const ownerId = req.auth.userId;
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
//       return res.status(404).json({
//         message: "Active booking not found",
//       });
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


import jwt from "jsonwebtoken";

const ALLOWED_ROLES = ["farmer", "buyer", "transport"];

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please log in.",
    });
  }

  const token = authorization.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      typeof decoded.sub !== "string" ||
      !ALLOWED_ROLES.includes(decoded.role)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    req.auth = {
      userId: decoded.sub,
      role: decoded.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Session expired or token is invalid.",
    });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission.",
      });
    }

    next();
  };
}