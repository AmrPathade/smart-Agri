import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import farmRoutes from "./routes/farmRoutes.js";
import cropRoutes from "./routes/cropRoutes.js";
// import farmRoutes from "./routes/farmRoutes.js";
import harvestRoutes from "./routes/harvestRoutes.js";
import produceRoutes from "./routes/ProduceRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";
// import buyerOrderRoutes from "./routes/buyerOrderRoutes.js";
import buyerOrderRoutes from "./routes/buyerOrderRoutes.js";
// import paymentRoutes from "./routes/paymentRoutes.js";
// import wishlistRoutes from "./routes/wishlistRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";

// import buyerOrderRoutes from "./routes/buyerOrderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import transportBookingRoutes from "./routes/transportBookingRoutes.js";
import transportOwnerRoutes from "./routes/transportOwnerRoutes.js";
import vehicleRoutes from "./routes/vehicleRoutes.js";
import buyerTransportRoutes from "./routes/buyerTransportRoutes.js";
import activeTripRoutes from "./routes/activeTripRoutes.js";
// import transportEarningsRoutes from "./routes/transportEarningsRoutes.js";
import transportEarningsRoutes from "./routes/transportEarningsRoutes.js";
// import transportProfileRoutes from "./routes/transportProfileRoutes.js";
// import transportProfileRoutes from "./routes/transportProfileRoutes.js";
import transportProfileRoutes from "./routes/transportProfileRoutes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({ message: "Welcome to KrishiConnect API" });
});

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/farms", farmRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/harvests", harvestRoutes);
app.use("/api/produce", produceRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/buyer-orders", buyerOrderRoutes);
// app.use("/api/payments", paymentRoutes);
// app.use("/api/buyer-orders", buyerOrderRoutes);
app.use("/api/payments", paymentRoutes);
// app.use("/api/wishlist", wishlistRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/transport-bookings", transportBookingRoutes);
app.use("/api/transport-owner", transportOwnerRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/buyer-transport", buyerTransportRoutes);
app.use("/api/transport-active-trips", activeTripRoutes);
// app.use("/api/transport-earnings", transportEarningsRoutes);
app.use("/api/transport-earnings", transportEarningsRoutes);
app.use("/api/transport-profile", transportProfileRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

app.use((error, req, res, next) => {
  console.error("API error:", error.message);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

export default app;