
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

async function backfillFarmerIds() {
  try {
    await connectDB();

    const farmers = await User.find({
      role: "farmer",
      farmerId: { $exists: false },
    }).select("_id");

    let count = 0;

    for (const farmer of farmers) {
      const id = `FARM-${farmer._id.toString().toUpperCase()}`;

      const result = await User.updateOne(
        {
          _id: farmer._id,
          role: "farmer",
          farmerId: { $exists: false },
        },
        {
          $set: { farmerId: id },
        }
      );

      count += result.modifiedCount;
      console.log(`Farmer ${farmer._id}: ${id}`);
    }

    console.log(`Migration complete. IDs assigned: ${count}`);
  } catch (error) {
    console.error("Farmer ID migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

backfillFarmerIds();
