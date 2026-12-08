import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProduceListing",
      required: true,
    },
  },
  { timestamps: true }
);

wishlistSchema.index({ buyer: 1, listing: 1 }, { unique: true });

export default mongoose.model("Wishlist", wishlistSchema);