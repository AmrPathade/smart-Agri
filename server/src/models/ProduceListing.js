
import mongoose from "mongoose";

const produceListingSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    harvest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Harvest",
      required: true,
    },

    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },

    cropName: {
      type: String,
      required: true,
      trim: true,
    },

    sellingQuantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    quantityUnit: {
      type: String,
      enum: ["kg", "quintal", "ton"],
      required: true,
    },

    pricePerUnit: {
      type: Number,
      required: true,
      min: 0.01,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    image: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["active", "sold", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

export default mongoose.model(
  "ProduceListing",
  produceListingSchema
);
