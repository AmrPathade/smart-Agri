
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProduceListing",
      required: true,
    },

    cropName: {
      type: String,
      required: true,
      trim: true,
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
    },

    pricePerUnit: {
      type: Number,
      required: true,
      min: 0.01,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    // Payment method
    paymentMethod: {
      type: String,
      enum: ["razorpay", "cod"],
      required: true,
    },

    // Payment status
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    // Razorpay details
    razorpayOrderId: {
      type: String,
      default: "",
    },

    paymentId: {
      type: String,
      default: "",
    },

    razorpaySignature: {
      type: String,
      default: "",
      select: false,
    },

    // Payment confirmation details
    paidAt: {
      type: Date,
      default: null,
    },

    codCollectedAt: {
      type: Date,
      default: null,
    },

    paymentConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Order status
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "ready",
        "shipped",
        "delivered",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },

    deliveryDetails: {
      fullName: {
        type: String,
        required: true,
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
      address: {
        type: String,
        required: true,
        trim: true,
      },
      city: {
        type: String,
        required: true,
        trim: true,
      },
      state: {
        type: String,
        required: true,
        trim: true,
      },
      pincode: {
        type: String,
        required: true,
        trim: true,
      },
    },
    notes: {
      type: String,
      default: "",
      trim: true,

    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
