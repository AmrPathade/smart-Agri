
import mongoose from "mongoose";

const farmSchema = new mongoose.Schema(
  {
    // Unique ID generated for every farm
    farmId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
    },

    // Farmer who owns this farm
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    // Basic farm details
    farmName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    village: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    // Land area and unit
    area: {
      type: Number,
      required: true,
      min: 0.01,
    },

    areaUnit: {
      type: String,
      enum: ["acre", "hectare"],
      required: true,
      default: "acre",
    },

    // Agricultural information
    soilType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "Unknown",
    },

    irrigationType: {
      type: String,
      enum: [
        "rainfed",
        "canal",
        "borewell",
        "drip",
        "sprinkler",
        "other",
      ],
      default: "other",
    },

    mainCrop: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    // Land ownership information
    ownershipType: {
      type: String,
      enum: ["owned", "leased", "shared", "other"],
      required: true,
    },

    // GPS location selected by the Farmer
    gpsLocation: {
      latitude: {
        type: Number,
        min: -90,
        max: 90,
      },

      longitude: {
        type: Number,
        min: -180,
        max: 180,
      },
    },

    // GeoJSON polygon boundary drawn on the map
    // Coordinates follow [longitude, latitude] order.
    boundary: {
      type: {
        type: String,
        enum: ["Polygon"],
      },

      coordinates: {
        type: [[[Number]]],
        default: undefined,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Farm = mongoose.model("Farm", farmSchema);

export default Farm;