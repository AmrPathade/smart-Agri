import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";

import Order from "../models/Order.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

router.use(requireAuth, requireRole("buyer"));

// Create Razorpay payment order
router.post("/create", async (req, res) => {
    try {
        const { orderId } = req.body;

        const order = await Order.findOne({
            _id: orderId,
            buyer: req.auth.userId,
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found",
            });
        }

        if (order.paymentStatus === "paid") {
            return res.status(400).json({
                message: "Order is already paid",
            });
        }

        if (
            order.orderStatus === "rejected" ||
            order.orderStatus === "cancelled"
        ) {
            return res.status(400).json({
                message: "This order cannot be paid",
            });
        }

        const razorpayOrder = await razorpay.orders.create({
            amount: Math.round(order.totalAmount * 100),
            currency: "INR",
            receipt: `kc_${order._id}`,
        });

        order.razorpayOrderId = razorpayOrder.id;
        order.paymentStatus = "pending";

        await order.save();

        res.json({
            success: true,
            razorpayOrder,
            key: process.env.RAZORPAY_KEY_ID,
            internalOrderId: order._id,
        });
    } catch (error) {
        console.error("Payment creation error:", error);

        res.status(500).json({
            message: "Failed to create payment",
        });
    }
});

// Verify payment
router.post("/verify", async (req, res) => {
    try {
        const {
            internalOrderId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = req.body;

        const order = await Order.findOne({
            _id: internalOrderId,
            // buyer: req.user._id,
            buyer: req.auth.userId,
        }).select("+razorpaySignature");

        if (!order) {
            return res.status(404).json({
                message: "Order not found",
            });
        }

        if (order.paymentStatus === "paid") {
            return res.json({
                success: true,
                message: "Payment already verified",
            });
        }

        if (
            !order.razorpayOrderId ||
            order.razorpayOrderId !== razorpay_order_id
        ) {
            return res.status(400).json({
                message: "Invalid Razorpay order",
            });
        }

        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const signaturesMatch =
            generatedSignature.length === razorpay_signature.length &&
            crypto.timingSafeEqual(
                Buffer.from(generatedSignature),
                Buffer.from(razorpay_signature)
            );

        if (!signaturesMatch) {
            order.paymentStatus = "failed";
            await order.save();
            console.log("PAYMENT SAVED SUCCESSFULLY:", order.paymentStatus);

            return res.status(400).json({
                message: "Payment signature verification failed",
            });
        }

        order.paymentStatus = "paid";
        order.paymentId = razorpay_payment_id;
        order.razorpaySignature = razorpay_signature;
        order.paidAt = new Date();
        // order.paymentConfirmedBy = "razorpay";
        order.paymentConfirmedBy = req.auth.userId;

        await order.save();

        res.json({
            success: true,
            message: "Payment verified successfully",
            order,
        });
    } catch (error) {
        console.error("Payment verification error:", error);

        res.status(500).json({
            message: "Payment verification failed",
        });
    }
});

export default router;