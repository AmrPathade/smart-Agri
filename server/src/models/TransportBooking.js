import mongoose from "mongoose";

const transportBookingSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    pickupAddress: {
      type: String,
      required: true,
      trim: true,
    },

    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },

    vehicleType: {
      type: String,
      enum: ["tractor", "pickup", "truck", "mini-truck", "any"],
      default: "any",
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },

    quantityUnit: {
      type: String,
      default: "kg",
    },

    estimatedPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    bookingStatus: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "rejected",
        "pickup",
        "in-transit",
        "delivered",
        "cancelled",
      ],
      default: "requested",
    },

    transportOwner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    razorpayOrderId: {
      type: String,
      default: null,
    },

    paymentId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model(
  "TransportBooking",
  transportBookingSchema
);