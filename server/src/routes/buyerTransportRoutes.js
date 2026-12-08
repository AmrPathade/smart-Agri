import express from "express";
import Vehicle from "../models/Vehicle.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("buyer"));

router.get("/vehicles", async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ available: true })
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    const counts = {
      total: vehicles.length,
      tractor: vehicles.filter((v) => v.vehicleType === "tractor").length,
      pickup: vehicles.filter((v) => v.vehicleType === "pickup").length,
      truck: vehicles.filter((v) => v.vehicleType === "truck").length,
      miniTruck: vehicles.filter((v) => v.vehicleType === "mini-truck").length,
    };

    res.status(200).json({
      success: true,
      counts,
      vehicles,
    });
  } catch (error) {
    console.error("Buyer transport error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
});

export default router;