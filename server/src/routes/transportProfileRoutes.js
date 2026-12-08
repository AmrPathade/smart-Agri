import mongoose from "mongoose";

const transportProfileSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    businessName: {
      type: String,
      trim: true,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      default: "",
    },

    pincode: {
      type: String,
      trim: true,
      default: "",
    },

    licenseNumber: {
      type: String,
      trim: true,
      default: "",
    },

    licenseDocumentUrl: {
      type: String,
      trim: true,
      default: "",
    },

    profileStatus: {
      type: String,
      enum: ["not-submitted", "pending", "verified", "rejected"],
      default: "not-submitted",
    },

    rejectionReason: {
      type: String,
      default: "",
    },

    submittedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("TransportProfile", transportProfileSchema);