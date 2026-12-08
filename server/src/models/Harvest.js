
import mongoose from "mongoose";

const harvestSchema = new mongoose.Schema(
  {
    harvestId: {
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

    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
      immutable: true,
    },

    cropId: {
      type: String,
      required: true,
      immutable: true,
    },

    harvestDate: {
      type: Date,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    quantityUnit: {
      type: String,
      enum: ["kg", "quintal", "ton"],
      required: true,
      default: "kg",
    },

    quality: {
      type: String,
      enum: ["A", "B", "C", "ungraded"],
      default: "ungraded",
    },

    storageLocation: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

harvestSchema.index({
  farmer: 1,
  harvestDate: -1,
});

const Harvest = mongoose.model("Harvest", harvestSchema);

export default Harvest;
