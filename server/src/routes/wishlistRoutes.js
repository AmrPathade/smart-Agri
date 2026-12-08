import express from "express";
import mongoose from "mongoose";

import Wishlist from "../models/Wishlist.js";
import ProduceListing from "../models/ProduceListing.js";

import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("buyer"));

// GET - Buyer's wishlist
router.get("/", async (req, res) => {
  try {
    const wishlist = await Wishlist.find({
      buyer: req.auth.userId,
    })
      .populate({
        path: "listing",
        populate: {
          path: "farmer",
          select: "name",
        },
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      wishlist,
    });
  } catch (error) {
    console.error("Wishlist fetch error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch wishlist",
    });
  }
});

// POST - Add listing to wishlist
router.post("/", async (req, res) => {
  try {
    const { listingId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID",
      });
    }

    const listing = await ProduceListing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }

    const existing = await Wishlist.findOne({
      buyer: req.auth.userId,
      listing: listingId,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Already added to wishlist",
      });
    }

    const item = await Wishlist.create({
      buyer: req.auth.userId,
      listing: listingId,
    });

    res.status(201).json({
      success: true,
      message: "Added to wishlist",
      item,
    });
  } catch (error) {
    console.error("Wishlist add error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add to wishlist",
    });
  }
});

// DELETE - Remove listing from wishlist
router.delete("/:listingId", async (req, res) => {
  try {
    const { listingId } = req.params;

    const removed = await Wishlist.findOneAndDelete({
      buyer: req.auth.userId,
      listing: listingId,
    });

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Wishlist item not found",
      });
    }

    res.json({
      success: true,
      message: "Removed from wishlist",
    });
  } catch (error) {
    console.error("Wishlist remove error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to remove wishlist item",
    });
  }
});

export default router;