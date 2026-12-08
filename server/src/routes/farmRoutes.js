
import { Router } from "express";
import mongoose from "mongoose";
import Farm from "../models/Farm.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth, requireRole("farmer"));

const editableFields = [
  "farmName",
  "village",
  "district",
  "state",
  "area",
  "areaUnit",
  "soilType",
  "irrigationType",
  "mainCrop",
  "ownershipType",
  "gpsLocation",
  "boundary",
];

function validText(value, min = 1, max = 100) {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max
  );
}

function validateField(field, value) {
  // GPS location validation
  if (field === "gpsLocation") {
    if (value === null) return true;

    return (
      typeof value === "object" &&
      !Array.isArray(value) &&
      Number.isFinite(value.latitude) &&
      value.latitude >= -90 &&
      value.latitude <= 90 &&
      Number.isFinite(value.longitude) &&
      value.longitude >= -180 &&
      value.longitude <= 180
    );
  }

  // GeoJSON polygon boundary validation
  if (field === "boundary") {
    if (value === null) return true;

    if (
      !value ||
      typeof value !== "object" ||
      value.type !== "Polygon" ||
      !Array.isArray(value.coordinates) ||
      value.coordinates.length === 0
    ) {
      return false;
    }

    const ring = value.coordinates[0];

    if (!Array.isArray(ring) || ring.length < 4) {
      return false;
    }

    const validPoints = ring.every(
      (point) =>
        Array.isArray(point) &&
        point.length >= 2 &&
        Number.isFinite(point[0]) &&
        point[0] >= -180 &&
        point[0] <= 180 &&
        Number.isFinite(point[1]) &&
        point[1] >= -90 &&
        point[1] <= 90
    );

    if (!validPoints) return false;

    // A GeoJSON polygon's first and last points must match.
    const first = ring[0];
    const last = ring[ring.length - 1];

    return first[0] === last[0] && first[1] === last[1];
  }

  if (field === "area") {
    return (
      value !== "" &&
      value !== null &&
      value !== undefined &&
      Number.isFinite(Number(value)) &&
      Number(value) >= 0.01
    );
  }

  if (field === "areaUnit") {
    return ["acre", "hectare"].includes(value);
  }

  if (field === "ownershipType") {
    return ["owned", "leased", "shared", "other"].includes(value);
  }

  if (field === "irrigationType") {
    return [
      "rainfed",
      "canal",
      "borewell",
      "drip",
      "sprinkler",
      "other",
    ].includes(value);
  }

  if (field === "soilType" || field === "mainCrop") {
    return value === "" || validText(value, 1, 100);
  }

  if (["farmName", "village", "district", "state"].includes(field)) {
    return validText(value, field === "farmName" ? 2 : 1, 100);
  }

  return false;
}

function cleanFarm(farm) {
  const data = farm.toObject();

  // Do not expose the owner's internal MongoDB user ID.
  delete data.owner;

  return data;
}

// CREATE FARM
router.post("/", async (req, res) => {
  try {
    const body = req.body || {};

    const requiredFields = [
      "farmName",
      "village",
      "district",
      "state",
      "area",
      "areaUnit",
      "ownershipType",
    ];

    for (const field of requiredFields) {
      if (
        body[field] === undefined ||
        body[field] === null ||
        body[field] === ""
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} is required.`,
        });
      }
    }

    for (const field of editableFields) {
      if (
        body[field] !== undefined &&
        !validateField(field, body[field])
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`,
        });
      }
    }

    const farmData = {
      farmId: `FARM-${new mongoose.Types.ObjectId()
        .toHexString()
        .toUpperCase()}`,

      owner: req.auth.userId,
      farmName: body.farmName.trim(),
      village: body.village.trim(),
      district: body.district.trim(),
      state: body.state.trim(),
      area: Number(body.area),
      areaUnit: body.areaUnit,
      ownershipType: body.ownershipType,
      soilType: body.soilType?.trim() || "Unknown",
      irrigationType: body.irrigationType || "other",
      mainCrop: body.mainCrop?.trim() || "",

      // Save GPS location when provided.
      ...(body.gpsLocation !== undefined
        ? { gpsLocation: body.gpsLocation }
        : {}),

      // Save GeoJSON boundary when provided.
      ...(body.boundary !== undefined
        ? { boundary: body.boundary }
        : {}),
    };

    const farm = await Farm.create(farmData);

    return res.status(201).json({
      success: true,
      message: "Farm created successfully.",
      farm: cleanFarm(farm),
    });
  } catch (error) {
    console.error("Create farm error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create farm.",
    });
  }
});

// GET ALL FARMS FOR THE LOGGED-IN FARMER
router.get("/", async (req, res) => {
  try {
    const farms = await Farm.find({
      owner: req.auth.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: farms.length,
      farms: farms.map(cleanFarm),
    });
  } catch (error) {
    console.error("List farms error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch farms.",
    });
  }
});

// GET ONE FARM
router.get("/:farmId", async (req, res) => {
  try {
    const farm = await Farm.findOne({
      farmId: req.params.farmId,
      owner: req.auth.userId,
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found.",
      });
    }

    return res.status(200).json({
      success: true,
      farm: cleanFarm(farm),
    });
  } catch (error) {
    console.error("Get farm error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch farm.",
    });
  }
});

// UPDATE FARM, INCLUDING GPS AND BOUNDARY
router.patch("/:farmId", async (req, res) => {
  try {
    const body = req.body || {};
    const keys = Object.keys(body);

    if (
      keys.length === 0 ||
      keys.some((key) => !editableFields.includes(key))
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid farm fields to update.",
      });
    }

    for (const field of keys) {
      if (!validateField(field, body[field])) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`,
        });
      }
    }

    const updates = {};

    for (const field of keys) {
      const value = body[field];

      if (field === "area") {
        updates[field] = Number(value);
      } else if (
        ["farmName", "village", "district", "state",
          "soilType", "mainCrop"].includes(field)
      ) {
        updates[field] = value.trim();
      } else {
        // Supports objects and null for GPS/boundary.
        updates[field] = value;
      }
    }

    const farm = await Farm.findOneAndUpdate(
      {
        farmId: req.params.farmId,
        owner: req.auth.userId,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Farm updated successfully.",
      farm: cleanFarm(farm),
    });
  } catch (error) {
    console.error("Update farm error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update farm.",
    });
  }
});

// DELETE FARM
router.delete("/:farmId", async (req, res) => {
  try {
    const farm = await Farm.findOneAndDelete({
      farmId: req.params.farmId,
      owner: req.auth.userId,
    });

    if (!farm) {
      return res.status(404).json({
        success: false,
        message: "Farm not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Farm deleted successfully.",
    });
  } catch (error) {
    console.error("Delete farm error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete farm.",
    });
  }
});

export default router;
