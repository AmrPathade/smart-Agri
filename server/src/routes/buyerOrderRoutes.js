import express from "express";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import ProduceListing from "../models/ProduceListing.js";
import Farm from "../models/Farm.js";
import {
    requireAuth,
    requireRole,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireAuth, requireRole("buyer"));

// GET - Fetch buyer's orders

router.get("/", async (req, res) => {
    try {
        const orders = await Order.find({
            buyer: req.auth.userId,
        })
            .populate("farmer", "name email")
            .populate("listing")
            .sort({ createdAt: -1 });

        // Add farmer farm GPS location to each listing
        const updatedOrders = await Promise.all(
            orders.map(async (order) => {
                const orderData = order.toObject();

                if (!orderData.farmer?._id) {
                    return orderData;
                }

                const farm = await Farm.findOne({
                    owner: orderData.farmer._id,
                    "gpsLocation.latitude": { $exists: true },
                    "gpsLocation.longitude": { $exists: true },
                }).select("farmName village district state gpsLocation");

                if (orderData.listing) {
                    orderData.listing.farm = farm;
                }

                return orderData;
            })
        );

        res.json({
            success: true,
            orders: updatedOrders,
        });
    } catch (error) {
        console.error("Buyer orders fetch error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch buyer orders",
        });
    }
});








// POST - Create buyer orders
router.post("/", async (req, res) => {
    try {
        const buyerId = req.auth.userId;

        const { items, deliveryDetails, notes } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty.",
            });
        }

        if (items.length > 50) {
            return res.status(400).json({
                message: "Too many items in a single checkout.",
            });
        }

        if (!deliveryDetails) {
            return res.status(400).json({
                message: "Delivery details are required.",
            });
        }

        const {
            fullName,
            phone,
            address,
            city,
            state,
            pincode,
        } = deliveryDetails;

        if (
            !fullName?.trim() ||
            !phone?.trim() ||
            !address?.trim() ||
            !city?.trim() ||
            !state?.trim() ||
            !pincode?.trim()
        ) {
            return res.status(400).json({
                message: "Complete all delivery details.",
            });
        }

        if (!/^[6-9]\d{9}$/.test(phone.trim())) {
            return res.status(400).json({
                message: "Invalid mobile number.",
            });
        }

        if (!/^\d{6}$/.test(pincode.trim())) {
            return res.status(400).json({
                message: "Invalid PIN code.",
            });
        }

        const listingIds = items.map((item) => item.listingId);

        if (
            listingIds.some(
                (id) => !mongoose.isValidObjectId(id)
            )
        ) {
            return res.status(400).json({
                message: "Invalid listing ID.",
            });
        }

        if (new Set(listingIds.map(String)).size !== listingIds.length) {
            return res.status(400).json({
                message: "Duplicate listings are not allowed.",
            });
        }

        // Load listings from the database
        const listings = await ProduceListing.find({
            _id: { $in: listingIds },
            status: "active",
        });

        if (listings.length !== items.length) {
            return res.status(400).json({
                message: "Some listings are unavailable.",
            });
        }

        const listingMap = new Map(
            listings.map((listing) => [
                listing._id.toString(),
                listing,
            ])
        );

        const validatedItems = [];

        for (const item of items) {
            const listing = listingMap.get(
                String(item.listingId)
            );

            const quantity = Number(item.quantity);

            if (!listing) {
                return res.status(400).json({
                    message: "Listing not found.",
                });
            }

            if (!Number.isFinite(quantity) || quantity <= 0) {
                return res.status(400).json({
                    message: "Invalid quantity.",
                });
            }

            if (quantity > listing.sellingQuantity) {
                return res.status(400).json({
                    message: `${listing.cropName} has insufficient stock.`,
                });
            }

            const price = Number(listing.pricePerUnit);

            if (!Number.isFinite(price) || price <= 0) {
                return res.status(400).json({
                    message: "Invalid listing price.",
                });
            }

            validatedItems.push({
                listing,
                quantity,
                price,
            });
        }

        const orders = [];

        // One order per listing
        for (const item of validatedItems) {
            const listing = item.listing;

            const order = await Order.create({
                buyer: buyerId,
                farmer: listing.farmer,
                listing: listing._id,
                cropName: listing.cropName,
                quantity: item.quantity,
                quantityUnit: listing.quantityUnit,
                pricePerUnit: item.price,
                totalAmount: item.quantity * item.price,

                paymentMethod: "razorpay",
                paymentStatus: "pending",

                orderStatus: "pending",

                deliveryDetails: {
                    fullName: fullName.trim(),
                    phone: phone.trim(),
                    address: address.trim(),
                    city: city.trim(),
                    state: state.trim(),
                    pincode: pincode.trim(),
                },

                notes: typeof notes === "string"
                    ? notes.trim()
                    : "",
            });

            orders.push(order);
        }

        return res.status(201).json({
            success: true,
            message: "Orders created successfully.",
            count: orders.length,
            orders,
        });
    } catch (error) {
        console.error("BUYER ORDER CREATION ERROR:", error);

        return res.status(500).json({
            message: "Failed to create orders.",
            error: error.message,
        });
    }
});

export default router;