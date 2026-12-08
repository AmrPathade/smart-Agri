import express from "express";
import ProduceListing from "../models/ProduceListing.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Buyer authentication
router.use(requireAuth, requireRole("buyer"));

// GET - Active marketplace listings
router.get("/", async (req, res) => {
  try {
    const listings = await ProduceListing.find({
      status: "active",
      sellingQuantity: { $gt: 0 },
    })
      .populate("farmer", "name email")
      .populate("crop")
      .populate("harvest")
      .sort({ createdAt: -1 });

    res.json({ listings });
  } catch (error) {
    console.error("MARKETPLACE ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch marketplace listings",
      error: error.message,
    });
  }
});

export default router;