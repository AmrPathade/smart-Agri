import express from "express";
import mongoose from "mongoose";
import Vehicle from "../models/Vehicle.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("transport"));

// GET - My Vehicles
router.get("/", async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ owner: req.auth.userId }).sort({
      createdAt: -1,
    });

    res.json({ success: true, vehicles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST - Add Vehicle
router.post("/", async (req, res) => {
  try {
    const {
      vehicleName,
      vehicleType,
      vehicleNumber,
      capacity,
      capacityUnit,
      driverName,
      driverPhone,
      pricePerKm,
      image,
    } = req.body;

    if (
      !vehicleName ||
      !vehicleType ||
      !vehicleNumber ||
      !capacity ||
      !driverName ||
      !driverPhone
    ) {
      return res.status(400).json({
        message: "Please fill all required fields",
      });
    }

    const existingVehicle = await Vehicle.findOne({
      owner: req.auth.userId,
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
    });

    if (existingVehicle) {
      return res.status(409).json({
        message: "This vehicle is already registered",
      });
    }

    const vehicle = await Vehicle.create({
      owner: req.auth.userId,
      vehicleName,
      vehicleType,
      vehicleNumber,
      capacity,
      capacityUnit,
      driverName,
      driverPhone,
      pricePerKm,
      image,
    });

    res.status(201).json({
      success: true,
      message: "Vehicle added successfully",
      vehicle,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT - Update Vehicle
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid vehicle ID" });
    }

    const vehicle = await Vehicle.findOne({
      _id: req.params.id,
      owner: req.auth.userId,
    });

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const allowedFields = [
      "vehicleName",
      "vehicleType",
      "vehicleNumber",
      "capacity",
      "capacityUnit",
      "driverName",
      "driverPhone",
      "pricePerKm",
      "image",
      "available",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        vehicle[field] = req.body[field];
      }
    });

    await vehicle.save();

    res.json({
      success: true,
      message: "Vehicle updated successfully",
      vehicle,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This vehicle number already exists",
      });
    }

    res.status(500).json({ message: error.message });
  }
});

// DELETE - Delete Vehicle
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid vehicle ID" });
    }

    const vehicle = await Vehicle.findOneAndDelete({
      _id: req.params.id,
      owner: req.auth.userId,
    });

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    res.json({
      success: true,
      message: "Vehicle deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;