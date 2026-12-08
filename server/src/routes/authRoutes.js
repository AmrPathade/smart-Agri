import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import mongoose from "mongoose";

const router = Router();

const ROLES = ["farmer", "buyer", "transport"];
const LANGUAGES = ["Hindi", "Marathi", "English"];
const BUYER_TYPES = [
    "individual",
    "retailer",
    "wholesaler",
    "processor",
    "restaurant",
];

function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validText(value, min = 1, max = 200) {
    return (
        typeof value === "string" &&
        value.trim().length >= min &&
        value.trim().length <= max
    );
}

function safeUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        farmerId: user.farmerId || null,
        mobile: user.mobile,
        role: user.role,
        profile: user.profile,
        createdAt: user.createdAt,
    };
}

function createToken(user) {
    return jwt.sign(
        { role: user.role },
        process.env.JWT_SECRET,
        {
            subject: user._id.toString(),
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
        }
    );
}

function jwtIsConfigured() {
    return (
        typeof process.env.JWT_SECRET === "string" &&
        process.env.JWT_SECRET.length >= 32
    );
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        if (!jwtIsConfigured()) {
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration is incomplete.",
            });
        }

        const body = req.body || {};
        const { name, email, mobile, password, confirmPassword, role } = body;

        if (!validText(name, 2, 80)) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 80 characters.",
            });
        }

        if (
            typeof email !== "string" ||
            !validEmail(email.trim()) ||
            email.length > 254
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address.",
            });
        }

        if (
            typeof mobile !== "string" ||
            !/^[6-9]\d{9}$/.test(mobile.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit Indian mobile number.",
            });
        }

        if (!ROLES.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Select a valid account role.",
            });
        }

        if (
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and no more than 72 UTF-8 bytes.",
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match.",
            });
        }

        // Validate fields according to the selected role.
        const profile = {};

        if (role === "farmer") {
            if (
                !validText(body.village, 1, 100) ||
                !validText(body.district, 1, 100) ||
                !validText(body.state, 1, 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Village, district and state are required for farmers.",
                });
            }

            if (
                body.preferredLanguage &&
                !LANGUAGES.includes(body.preferredLanguage)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Select a valid preferred language.",
                });
            }

            profile.village = body.village.trim();
            profile.district = body.district.trim();
            profile.state = body.state.trim();
            profile.preferredLanguage = body.preferredLanguage || "Marathi";
        }

        if (role === "buyer") {
            if (!BUYER_TYPES.includes(body.buyerType)) {
                return res.status(400).json({
                    success: false,
                    message: "Select a valid buyer type.",
                });
            }

            if (!validText(body.address, 1, 300)) {
                return res.status(400).json({
                    success: false,
                    message: "Address is required for buyers.",
                });
            }

            if (body.businessName && !validText(body.businessName, 1, 150)) {
                return res.status(400).json({
                    success: false,
                    message: "Business name must contain at most 150 characters.",
                });
            }

            profile.buyerType = body.buyerType;
            profile.address = body.address.trim();

            if (body.businessName) {
                profile.businessName = body.businessName.trim();
            }
        }

        if (role === "transport") {
            if (
                !validText(body.address, 1, 300) ||
                !validText(body.city, 1, 100) ||
                !validText(body.district, 1, 100) ||
                !validText(body.state, 1, 100)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Address, city, district and state are required for transport owners.",
                });
            }

            profile.address = body.address.trim();
            profile.city = body.city.trim();
            profile.district = body.district.trim();
            profile.state = body.state.trim();
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            farmerId:
                role === "farmer"
                    ? `FARM-${new mongoose.Types.ObjectId().toHexString().toUpperCase()}`
                    : undefined,
            mobile: mobile.trim(),
            passwordHash,
            role,
            profile,
        });

        const token = createToken(user);

        return res.status(201).json({
            success: true,
            message: "Registration successful.",
            token,
            user: safeUser(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists.",
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to register right now.",
        });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        if (!jwtIsConfigured()) {
            return res.status(500).json({
                success: false,
                message: "Server authentication configuration is incomplete.",
            });
        }

        const body = req.body || {};
        const { email, password, role } = body;

        if (
            typeof email !== "string" ||
            !validEmail(email.trim()) ||
            typeof password !== "string" ||
            !ROLES.includes(role)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email, password and account role.",
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
            role,
        }).select("+passwordHash");

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email, password or account role.",
            });
        }

        const token = createToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: safeUser(user),
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to log in right now.",
        });
    }
});



router.get("/me", requireAuth, async (req, res) => {
    try {
        const user = await User.findById(req.auth.userId);

        if (!user || user.role !== req.auth.role) {
            return res.status(401).json({
                success: false,
                message: "User account is no longer available. Please log in again.",
            });
        }

        return res.status(200).json({
            success: true,
            user: safeUser(user),
        });
    } catch (error) {
        console.error("Current user lookup failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to verify your account.",
        });
    }
});



router.patch("/profile", requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const fieldsToUpdate = {};

    const validText = (value, min = 1, max = 200) =>
      typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max;

    if ("name" in body) {
      if (!validText(body.name, 2, 80)) {
        return res.status(400).json({
          success: false,
          message: "Name must contain 2 to 80 characters.",
        });
      }

      fieldsToUpdate.name = body.name.trim();
    }

    if ("mobile" in body) {
      if (
        typeof body.mobile !== "string" ||
        !/^[6-9]\d{9}$/.test(body.mobile.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid 10-digit Indian mobile number.",
        });
      }

      fieldsToUpdate.mobile = body.mobile.trim();
    }

    const profileFields = {
      farmer: [
        "village",
        "district",
        "state",
        "preferredLanguage",
      ],
      buyer: [
        "businessName",
        "buyerType",
        "address",
      ],
      transport: [
        "address",
        "city",
        "district",
        "state",
      ],
    };

    const textLimits = {
      village: 100,
      district: 100,
      state: 100,
      businessName: 150,
      address: 300,
      city: 100,
    };

    const allowedFields = profileFields[req.auth.role] || [];

    for (const field of allowedFields) {
      if (!(field in body)) continue;

      const value = body[field];

      if (field === "preferredLanguage") {
        if (!["Hindi", "Marathi", "English"].includes(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid preferred language.",
          });
        }
      } else if (field === "buyerType") {
        if (
          ![
            "individual",
            "retailer",
            "wholesaler",
            "processor",
            "restaurant",
          ].includes(value)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid buyer type.",
          });
        }
      } else if (
        !validText(value, 1, textLimits[field])
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid value for ${field}.`,
        });
      }

      fieldsToUpdate[`profile.${field}`] =
        typeof value === "string" ? value.trim() : value;
    }

    if (Object.keys(fieldsToUpdate).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields provided.",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.auth.userId,
        role: req.auth.role,
      },
      { $set: fieldsToUpdate },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: safeUser(user),
    });
  } catch (error) {
    console.error("Profile update failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile right now.",
    });
  }
});


export default router;