
import express from "express";
import mongoose from "mongoose";

import ProduceListing from "../models/ProduceListing.js";
import Harvest from "../models/Harvest.js";
import Crop from "../models/Crop.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Farmer authentication
router.use(requireAuth, requireRole("farmer"));

// GET - Farmer's listings
router.get("/", async (req, res) => {
  try {
    const farmerId = req.auth.userId;

    const listings = await ProduceListing.find({
      farmer: farmerId,
    })
      .populate("harvest")
      .populate("crop")
      .sort({ createdAt: -1 });

    res.json({ listings });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch listings",
      error: error.message,
    });
  }
});

// POST - Create new listing
router.post("/", async (req, res) => {
  try {
    const farmerId = req.auth.userId;

    const {
      harvestId,
      sellingQuantity,
      quantityUnit,
      pricePerUnit,
      description,
      image,
    } = req.body;

    if (!mongoose.isValidObjectId(harvestId)) {
      return res.status(400).json({
        message: "Valid harvest ID is required",
      });
    }

    const quantity = Number(sellingQuantity);
    const price = Number(pricePerUnit);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: "Enter a valid selling quantity",
      });
    }

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        message: "Enter a valid price",
      });
    }

    if (!["kg", "quintal", "ton"].includes(quantityUnit)) {
      return res.status(400).json({
        message: "Invalid quantity unit",
      });
    }

    const harvest = await Harvest.findOne({
      _id: harvestId,
      farmer: farmerId,
    });

    if (!harvest) {
      return res.status(404).json({
        message: "Harvest record not found",
      });
    }

    if (harvest.quantityUnit !== quantityUnit) {
      return res.status(400).json({
        message: "Selling unit must match harvest unit",
      });
    }

    const alreadyListed = await ProduceListing.aggregate([
      {
        $match: {
          harvest: harvest._id,
          status: "active",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$sellingQuantity" },
        },
      },
    ]);

    const activeQuantity = alreadyListed[0]?.total || 0;

    if (activeQuantity + quantity > harvest.quantity) {
      return res.status(400).json({
        message: "Selling quantity exceeds available harvest",
        availableQuantity: harvest.quantity - activeQuantity,
      });
    }

    const crop = await Crop.findOne({
      _id: harvest.crop,
      farmer: farmerId,
    });

    if (!crop) {
      return res.status(404).json({
        message: "Related crop not found",
      });
    }

    const listing = await ProduceListing.create({
      farmer: farmerId,
      harvest: harvest._id,
      crop: crop._id,
      // cropName: harvest.cropName || crop.cropName || crop.name,

      cropName:
        harvest.cropName ||
        harvest.crop?.cropType ||
        crop.cropType ||
        crop.cropName ||
        crop.name ||
        "Unknown Crop",

      sellingQuantity: quantity,
      quantityUnit,
      pricePerUnit: price,
      description,
      image,
    });

    res.status(201).json({
      message: "Produce listed successfully",
      listing,
    });
  } catch (error) {
      console.error("CREATE LISTING ERROR:", error);
    res.status(500).json({
      message: "Failed to create listing",
      error: error.message,
    });
  }
});

// PATCH - Update listing status
router.patch("/:id/status", async (req, res) => {
  try {
    const farmerId = req.auth.userId;
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        message: "Invalid listing status",
      });
    }

    const listing = await ProduceListing.findOneAndUpdate(
      {
        _id: req.params.id,
        farmer: farmerId,
        status: { $ne: "sold" },
      },
      { status },
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(404).json({
        message: "Listing not found or already sold",
      });
    }

    res.json({
      message: "Listing status updated",
      listing,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update listing",
      error: error.message,
    });
  }
});

export default router;
