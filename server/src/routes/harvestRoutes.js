
import { Router } from "express";
import mongoose from "mongoose";

import Harvest from "../models/Harvest.js";
import Crop from "../models/Crop.js";

import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth, requireRole("farmer"));

function parseDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

// GET ALL HARVEST RECORDS
router.get("/", async (req, res) => {
  try {
    const harvests = await Harvest.find({
      farmer: req.auth.userId,
    })
      .populate("crop", "cropType cropId area areaUnit")
      .sort({ harvestDate: -1 });

    return res.json({
      success: true,
      count: harvests.length,
      harvests,
    });
  } catch (error) {
    console.error("Fetch harvests:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch harvest records.",
    });
  }
});

// CREATE HARVEST RECORD
router.post("/", async (req, res) => {
  try {
    const {
      cropId,
      harvestDate,
      quantity,
      quantityUnit,
      quality,
      storageLocation,
      notes,
    } = req.body || {};

    if (
      typeof cropId !== "string" ||
      !cropId.trim() ||
      !mongoose.isValidObjectId(cropId) ||
      !harvestDate ||
      quantity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide crop, harvest date and quantity.",
      });
    }

    const crop = await Crop.findOne({
      _id: cropId,
      farmer: req.auth.userId,
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Crop not found in your account.",
      });
    }

    if (crop.status !== "growing") {
      return res.status(400).json({
        success: false,
        message: "Only growing crops can receive harvest records.",
      });
    }

    const parsedDate = parseDate(harvestDate);
    const amount = Number(quantity);

    if (!parsedDate || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid harvest date and positive quantity.",
      });
    }

    if (
      !["kg", "quintal", "ton"].includes(quantityUnit)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quantity unit.",
      });
    }

    if (
      !["A", "B", "C", "ungraded"].includes(quality)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid crop quality.",
      });
    }

    if (
      typeof storageLocation !== "string" ||
      storageLocation.length > 150 ||
      typeof notes !== "string" ||
      notes.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Storage location or notes are too long.",
      });
    }

    const harvest = await Harvest.create({
      harvestId: `HAR-${new mongoose.Types.ObjectId()
        .toHexString()
        .toUpperCase()}`,
      farmer: req.auth.userId,
      crop: crop._id,
      cropId: crop.cropId,
      harvestDate: parsedDate,
      quantity: amount,
      quantityUnit,
      quality,
      storageLocation: storageLocation.trim(),
      notes: notes.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Harvest record created successfully.",
      harvest,
    });
  } catch (error) {
    console.error("Create harvest:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create harvest record.",
    });
  }
});

// MARK CROP AS FULLY HARVESTED
router.patch("/complete-crop/:cropId", async (req, res) => {
  try {
    const crop = await Crop.findOne({
      _id: req.params.cropId,
      farmer: req.auth.userId,
    });

    if (!crop) {
      return res.status(404).json({
        success: false,
        message: "Crop not found.",
      });
    }

    if (crop.status === "harvested") {
      return res.status(400).json({
        success: false,
        message: "This crop is already marked as harvested.",
      });
    }

    const hasHarvest = await Harvest.exists({
      crop: crop._id,
      farmer: req.auth.userId,
    });

    if (!hasHarvest) {
      return res.status(400).json({
        success: false,
        message: "Record at least one harvest before completing this crop.",
      });
    }

    crop.status = "harvested";
    await crop.save();

    return res.json({
      success: true,
      message: "Crop marked as fully harvested.",
      crop,
    });
  } catch (error) {
    console.error("Complete crop:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to complete crop harvesting.",
    });
  }
});

export default router;
