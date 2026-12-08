import express from "express";
import TransportBooking from "../models/TransportBooking.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("transport"));

router.get("/", async (req, res) => {
  try {
    const ownerId = req.auth.userId;

    const bookings = await TransportBooking.find({
      transportOwner: ownerId,
    })
      .populate("buyer", "name email")
      .populate("vehicle")
      .sort({ createdAt: -1 });

    const completedTrips = bookings.filter(
      (b) => b.status === "delivered"
    );

    const getAmount = (booking) =>
      Number(
        booking.amount ||
        booking.fare ||
        booking.price ||
        booking.totalAmount ||
        booking.transportCost ||
        0
      );

    const totalEarnings = completedTrips.reduce(
      (sum, b) => sum + getAmount(b),
      0
    );

    const pendingTrips = bookings.filter(
      (b) => b.status !== "delivered" && b.status !== "rejected"
    );

    const pendingAmount = pendingTrips.reduce(
      (sum, b) => sum + getAmount(b),
      0
    );

    res.json({
      success: true,
      totalEarnings,
      completedTrips: completedTrips.length,
      pendingTrips: pendingTrips.length,
      pendingAmount,
      bookings: bookings.map((b) => ({
        ...b.toObject(),
        earningAmount: getAmount(b),
      })),
    });
  } catch (error) {
    console.error("Transport earnings error:", error);
    res.status(500).json({ message: error.message });
  }
});

export default router;