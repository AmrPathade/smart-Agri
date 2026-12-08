
import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: ["seed", "sowing", "growth", "health", "harvest"],
      required: true,
    },

    description: {
      type: String,
      default: "",
      maxlength: 500,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "completed", "skipped"],
      default: "pending",
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: false }
);

const cropSchema = new mongoose.Schema(
  {
    cropId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
      index: true,
    },

    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      immutable: true,
      index: true,
    },

    // Crop identification
    cropType: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    season: {
      type: String,
      enum: ["kharif", "rabi", "summer", "whole-year", "other"],
      default: "other",
    },

    // Seed details
    seedVariety: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    seedBrand: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    seedLotNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    seedSource: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    seedTreatmentNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    sowingMethod: {
      type: String,
      enum: [
        "direct-seeding",
        "transplanting",
        "dibbling",
        "broadcasting",
        "nursery-transplanting",
        "other",
      ],
      default: "other",
    },

    // Sowing and harvest planning
    sowingDate: {
      type: Date,
      required: true,
    },

    expectedHarvestDate: {
      type: Date,
      required: true,
    },

    cropDurationDays: {
      type: Number,
      min: 1,
      max: 500,
      default: 120,
    },

    // Area must use the associated farm's unit.
    area: {
      type: Number,
      required: true,
      min: 0.01,
    },

    areaUnit: {
      type: String,
      enum: ["acre", "hectare"],
      required: true,
    },

    // Rate is supplied by the farmer from a seed label
    // or a verified local recommendation; it is not guessed.
    seedRatePerAreaUnit: {
      type: Number,
      min: 0,
      default: null,
    },

    seedQuantityKg: {
      type: Number,
      min: 0,
      default: null,
    },

    status: {
      type: String,
      enum: ["planned", "growing", "harvested"],
      default: "growing",
    },

    // Persisted crop-calendar reminders
    calendarTasks: {
      type: [taskSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

cropSchema.index({ farmer: 1, createdAt: -1 });

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
