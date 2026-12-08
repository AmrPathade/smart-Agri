
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";

import Crop from "../models/Crop.js";
import Farm from "../models/Farm.js";
import {
    requireAuth,
    requireRole,
} from "../middleware/authMiddleware.js";
import { generateCropTasks } from "../utils/cropCalendar.js";

const router = Router();

router.use(requireAuth, requireRole("farmer"));

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter(req, file, callback) {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        callback(
            null,
            allowedTypes.includes(file.mimetype)
        );
    },
});

function validText(value, min = 1, max = 200) {
    return (
        typeof value === "string" &&
        value.trim().length >= min &&
        value.trim().length <= max
    );
}

function parseDateOnly(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return null;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        return null;
    }

    return date;
}

function addDays(date, days) {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
}

function safeCrop(crop) {
    const result = crop.toObject();
    delete result.farmer;
    return result;
}

function seedDetailsFromBody(body) {
    return {
        seedVariety: body.seedVariety?.trim() || "",
        seedBrand: body.seedBrand?.trim() || "",
        seedLotNumber: body.seedLotNumber?.trim() || "",
        seedSource: body.seedSource?.trim() || "",
        seedTreatmentNotes: body.seedTreatmentNotes?.trim() || "",
        sowingMethod: body.sowingMethod || "other",
        season: body.season || "other",
    };
}

function validateSeedDetails(body) {
    const textFields = [
        ["seedVariety", 150],
        ["seedBrand", 150],
        ["seedLotNumber", 100],
        ["seedSource", 200],
        ["seedTreatmentNotes", 500],
    ];

    for (const [field, max] of textFields) {
        if (
            body[field] !== undefined &&
            body[field] !== "" &&
            !validText(body[field], 1, max)
        ) {
            return `${field} is invalid.`;
        }
    }

    if (
        body.season !== undefined &&
        ![
            "kharif",
            "rabi",
            "summer",
            "whole-year",
            "other",
        ].includes(body.season)
    ) {
        return "Invalid crop season.";
    }

    if (
        body.sowingMethod !== undefined &&
        ![
            "direct-seeding",
            "transplanting",
            "dibbling",
            "broadcasting",
            "nursery-transplanting",
            "other",
        ].includes(body.sowingMethod)
    ) {
        return "Invalid sowing method.";
    }

    return null;
}

// LEAF IMAGE DIAGNOSIS
// Upload field name: leafImage
router.post(
    "/diagnose-leaf",
    (req, res, next) => {
        upload.single("leafImage")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Upload one JPG, PNG or WebP image smaller than 5 MB.",
                });
            }

            next();
        });
    },
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload a clear leaf image.",
                });
            }

            if (!process.env.GEMINI_API_KEY) {
                return res.status(503).json({
                    success: false,
                    message:
                        "AI diagnosis is not configured. Add GEMINI_API_KEY to server/.env.",
                });
            }

            const ai = new GoogleGenAI({
                apiKey: process.env.GEMINI_API_KEY,
            });

            const schema = {
                type: "object",
                properties: {
                    plantIdentification: { type: "string" },
                    possibleIssue: { type: "string" },
                    confidence: {
                        type: "string",
                        enum: ["low", "medium", "high"],
                    },
                    visibleSymptoms: {
                        type: "array",
                        items: { type: "string" },
                    },
                    possibleCauses: {
                        type: "array",
                        items: { type: "string" },
                    },
                    safeNextSteps: {
                        type: "array",
                        items: { type: "string" },
                    },
                    avoidActions: {
                        type: "array",
                        items: { type: "string" },
                    },
                    needsExpertReview: { type: "boolean" },
                    disclaimer: { type: "string" },
                },
                required: [
                    "plantIdentification",
                    "possibleIssue",
                    "confidence",
                    "visibleSymptoms",
                    "possibleCauses",
                    "safeNextSteps",
                    "avoidActions",
                    "needsExpertReview",
                    "disclaimer",
                ],
            };

            const prompt = `
You are a cautious agricultural image-screening assistant.

Review this plant or leaf photograph.

Return:
- A tentative plant/crop identification, or say "Uncertain".
- The visible symptoms.
- Possible issue or causes, without claiming certainty from one image.
- Safe, non-chemical next steps such as taking clearer photos,
  checking other leaves and recording the crop growth stage.
- Actions the farmer should avoid until the problem is verified.
- Whether a local agricultural expert should review the issue.

Do not invent a disease if the image is unclear.
Do not prescribe pesticide products, chemical doses or tank mixtures.
If symptoms overlap between disease, pests, nutrient issues or water stress,
say so clearly.
Set confidence conservatively.
Set needsExpertReview to true whenever evidence is insufficient
or the problem might require treatment decisions.
All advice is preliminary and must be checked against local crop guidance.
Return only JSON matching the supplied schema.
`;

            const response = await ai.interactions.create({
                model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
                input: [
                    { type: "text", text: prompt },
                    {
                        type: "image",
                        data: req.file.buffer.toString("base64"),
                        mime_type: req.file.mimetype,
                    },
                ],
                response_format: {
                    type: "text",
                    mime_type: "application/json",
                    schema,
                },
            });

            const output = response.output_text;

            if (!output) {
                throw new Error("AI returned an empty response.");
            }

            const diagnosis = JSON.parse(output);

            return res.json({
                success: true,
                diagnosis,
                message:
                    "Preliminary image assessment generated. Verify before taking action.",
            });
        } catch (error) {
            console.error("Leaf diagnosis error:", error.message);

            return res.status(502).json({
                success: false,
                message:
                    "Leaf diagnosis failed. Try a clearer photo or verify your Gemini API configuration.",
            });
        }
    }
);

// CREATE CROP
router.post("/", async (req, res) => {
    try {
        const body = req.body || {};

        if (
            !validText(body.farmId, 5, 100) ||
            !validText(body.cropType, 2, 100)
        ) {
            return res.status(400).json({
                success: false,
                message: "Select a farm and enter a valid crop type.",
            });
        }

        const seedError = validateSeedDetails(body);

        if (seedError) {
            return res.status(400).json({
                success: false,
                message: seedError,
            });
        }

        // const farm = await Farm.findOne({
        //     farmId: body.farmId,
        //     owner: req.auth.userId,
        // });

        const requestedFarmId = String(body.farmId).trim();

        const farmIdentifiers = [
            { farmId: requestedFarmId },
        ];

        if (mongoose.Types.ObjectId.isValid(requestedFarmId)) {
            farmIdentifiers.push({
                _id: requestedFarmId,
            });
        }

        const farm = await Farm.findOne({
            owner: req.auth.userId,
            $or: farmIdentifiers,
        });

        console.log("CROP FARM CHECK:", {
            requestedFarmId,
            authenticatedUserId: String(req.auth.userId),
            farmFound: Boolean(farm),
            matchedFarmId: farm?.farmId,
        });





        if (!farm) {
            return res.status(404).json({
                success: false,
                message: "Farm not found for this account.",
            });
        }

        const sowingDate = parseDateOnly(body.sowingDate);
        const area = Number(body.area);
        const cropDurationDays = Number(body.cropDurationDays);
        const expectedHarvestDate = body.expectedHarvestDate
            ? parseDateOnly(body.expectedHarvestDate)
            : sowingDate && Number.isInteger(cropDurationDays)
                ? addDays(sowingDate, cropDurationDays)
                : null;

        if (
            !sowingDate ||
            !expectedHarvestDate ||
            expectedHarvestDate < sowingDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid sowing and harvest dates.",
            });
        }

        if (
            !Number.isInteger(cropDurationDays) ||
            cropDurationDays < 1 ||
            cropDurationDays > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Crop duration must be between 1 and 500 days.",
            });
        }

        if (
            !Number.isFinite(area) ||
            area < 0.01 ||
            area > farm.area
        ) {
            return res.status(400).json({
                success: false,
                message: `Crop area must be between 0.01 and ${farm.area} ${farm.areaUnit}.`,
            });
        }

        let seedRate = null;
        let seedQuantityKg = null;

        if (
            body.seedRatePerAreaUnit !== undefined &&
            body.seedRatePerAreaUnit !== null &&
            body.seedRatePerAreaUnit !== ""
        ) {
            seedRate = Number(body.seedRatePerAreaUnit);

            if (!Number.isFinite(seedRate) || seedRate < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Seed rate must be zero or a positive number.",
                });
            }

            seedQuantityKg = Number((area * seedRate).toFixed(3));
        }

        const crop = await Crop.create({
            cropId: `CROP-${new mongoose.Types.ObjectId()
                .toHexString()
                .toUpperCase()}`,

            farmer: req.auth.userId,
            farm: farm._id,
            cropType: body.cropType.trim(),
            ...seedDetailsFromBody(body),
            sowingDate,
            expectedHarvestDate,
            cropDurationDays,
            area,
            areaUnit: farm.areaUnit,
            seedRatePerAreaUnit: seedRate,
            seedQuantityKg,
            status: sowingDate.getTime() > Date.now()
                ? "planned"
                : "growing",

            calendarTasks: generateCropTasks(
                sowingDate,
                expectedHarvestDate,
                cropDurationDays
            ),
        });

        await crop.populate("farm", "farmId farmName area areaUnit");

        return res.status(201).json({
            success: true,
            message: "Crop and seed plan created successfully.",
            crop: safeCrop(crop),
        });
    } catch (error) {
        console.error("Create crop error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create crop.",
        });
    }
});

// GET FARMER'S CROPS
router.get("/", async (req, res) => {
    try {
        const filter = { farmer: req.auth.userId };

        if (req.query.farmId) {
            const farm = await Farm.findOne({
                farmId: req.query.farmId,
                owner: req.auth.userId,
            });

            if (!farm) {
                return res.status(404).json({
                    success: false,
                    message: "Farm not found.",
                });
            }

            filter.farm = farm._id;
        }

        const crops = await Crop.find(filter)
            .populate("farm", "farmId farmName area areaUnit")
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            count: crops.length,
            crops: crops.map(safeCrop),
        });
    } catch (error) {
        console.error("List crops error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch crops.",
        });
    }
});

// UPDATE A CROP TASK
router.patch("/:cropId/tasks/:taskId", async (req, res) => {
    try {
        const { status } = req.body || {};

        if (!["pending", "completed", "skipped"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status.",
            });
        }

        const crop = await Crop.findOne({
            cropId: req.params.cropId,
            farmer: req.auth.userId,
        });

        if (!crop) {
            return res.status(404).json({
                success: false,
                message: "Crop not found.",
            });
        }

        const task = crop.calendarTasks.id(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Crop task not found.",
            });
        }

        task.status = status;
        task.completedAt = status === "completed" ? new Date() : null;

        await crop.save();

        return res.json({
            success: true,
            message: "Crop task updated.",
            task,
        });
    } catch (error) {
        console.error("Update crop task error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update crop task.",
        });
    }
});

// GET ONE CROP
router.get("/:cropId", async (req, res) => {
    try {
        const crop = await Crop.findOne({
            cropId: req.params.cropId,
            farmer: req.auth.userId,
        }).populate("farm", "farmId farmName area areaUnit");

        if (!crop) {
            return res.status(404).json({
                success: false,
                message: "Crop not found.",
            });
        }

        return res.json({
            success: true,
            crop: safeCrop(crop),
        });
    } catch (error) {
        console.error("Get crop error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch crop.",
        });
    }
});

// UPDATE CROP / SEED PLAN
router.patch("/:cropId", async (req, res) => {
    try {
        const body = req.body || {};
        const allowed = [
            "cropType",
            "season",
            "seedVariety",
            "seedBrand",
            "seedLotNumber",
            "seedSource",
            "seedTreatmentNotes",
            "sowingMethod",
            "sowingDate",
            "expectedHarvestDate",
            "cropDurationDays",
            "area",
            "seedRatePerAreaUnit",
            "status",
        ];

        const keys = Object.keys(body);

        if (
            keys.length === 0 ||
            keys.some((key) => !allowed.includes(key))
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide valid crop fields to update.",
            });
        }

        const seedError = validateSeedDetails(body);

        if (seedError) {
            return res.status(400).json({
                success: false,
                message: seedError,
            });
        }

        const crop = await Crop.findOne({
            cropId: req.params.cropId,
            farmer: req.auth.userId,
        });

        if (!crop) {
            return res.status(404).json({
                success: false,
                message: "Crop not found.",
            });
        }

        const farm = await Farm.findOne({
            _id: crop.farm,
            owner: req.auth.userId,
        });

        if (!farm) {
            return res.status(404).json({
                success: false,
                message: "Associated farm not found.",
            });
        }

        const updates = {};

        for (const field of keys) {
            const value = body[field];

            if (field === "cropType") {
                if (!validText(value, 2, 100)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid crop type.",
                    });
                }

                updates[field] = value.trim();
            } else if (
                [
                    "seedVariety",
                    "seedBrand",
                    "seedLotNumber",
                    "seedSource",
                    "seedTreatmentNotes",
                ].includes(field)
            ) {
                updates[field] = value.trim();
            } else if (
                field === "sowingDate" ||
                field === "expectedHarvestDate"
            ) {
                const date = parseDateOnly(value);

                if (!date) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid ${field}.`,
                    });
                }

                updates[field] = date;
            } else if (field === "cropDurationDays") {
                const duration = Number(value);

                if (
                    !Number.isInteger(duration) ||
                    duration < 1 ||
                    duration > 500
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Crop duration must be between 1 and 500 days.",
                    });
                }

                updates[field] = duration;
            } else if (field === "area") {
                const area = Number(value);

                if (
                    !Number.isFinite(area) ||
                    area < 0.01 ||
                    area > farm.area
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Crop area exceeds the farm area or is invalid.",
                    });
                }

                updates.area = area;
            } else if (field === "seedRatePerAreaUnit") {
                if (value === "" || value === null) {
                    updates.seedRatePerAreaUnit = null;
                } else if (
                    !Number.isFinite(Number(value)) ||
                    Number(value) < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid seed rate.",
                    });
                } else {
                    updates.seedRatePerAreaUnit = Number(value);
                }
            } else if (field === "status") {
                if (!["planned", "growing", "harvested"].includes(value)) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid crop status.",
                    });
                }

                updates.status = value;
            } else {
                updates[field] = value;
            }
        }

        const sowingDate = updates.sowingDate || crop.sowingDate;
        const cropDurationDays =
            updates.cropDurationDays ?? crop.cropDurationDays;

        if (
            updates.expectedHarvestDate === undefined &&
            (updates.sowingDate !== undefined ||
                updates.cropDurationDays !== undefined)
        ) {
            updates.expectedHarvestDate = addDays(
                sowingDate,
                cropDurationDays
            );
        }

        const expectedHarvestDate =
            updates.expectedHarvestDate || crop.expectedHarvestDate;

        if (expectedHarvestDate < sowingDate) {
            return res.status(400).json({
                success: false,
                message: "Harvest date must be on or after sowing date.",
            });
        }

        Object.assign(crop, updates);

        if (updates.seedRatePerAreaUnit !== undefined ||
            updates.area !== undefined) {
            crop.seedQuantityKg =
                crop.seedRatePerAreaUnit === null ||
                    crop.seedRatePerAreaUnit === undefined
                    ? null
                    : Number(
                        (crop.area * crop.seedRatePerAreaUnit).toFixed(3)
                    );
        }

        if (
            updates.sowingDate !== undefined ||
            updates.expectedHarvestDate !== undefined ||
            updates.cropDurationDays !== undefined
        ) {
            crop.calendarTasks = generateCropTasks(
                crop.sowingDate,
                crop.expectedHarvestDate,
                crop.cropDurationDays
            );
        }

        await crop.save();
        await crop.populate("farm", "farmId farmName area areaUnit");

        return res.json({
            success: true,
            message: "Crop and seed plan updated successfully.",
            crop: safeCrop(crop),
        });
    } catch (error) {
        console.error("Update crop error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update crop.",
        });
    }
});

// DELETE CROP
router.delete("/:cropId", async (req, res) => {
    try {
        const crop = await Crop.findOneAndDelete({
            cropId: req.params.cropId,
            farmer: req.auth.userId,
        });

        if (!crop) {
            return res.status(404).json({
                success: false,
                message: "Crop not found.",
            });
        }

        return res.json({
            success: true,
            message: "Crop deleted successfully.",
        });
    } catch (error) {
        console.error("Delete crop error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete crop.",
        });
    }
});

router.post("/", requireAuth, requireRole("farmer"), async (req, res) => {
    try {
        const farmerId = req.user?.id || req.user?._id;

        if (!farmerId) {
            return res.status(401).json({
                success: false,
                message: "Please log in again.",
            });
        }

        const {
            farmId,
            cropType,
            season,
            seedVariety,
            seedBrand,
            seedSource,
            sowingMethod,
            sowingDate,
            expectedHarvestDate,
            cropDurationDays,
            area,
            areaUnit,
            seedQuantityKg,
            status,
        } = req.body;

        if (
            !farmId ||
            !cropType?.trim() ||
            !sowingDate ||
            !expectedHarvestDate ||
            !area
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required crop fields.",
            });
        }

        const farm = await Farm.findOne({
            _id: farmId,
            owner: farmerId,
        });

        if (!farm) {
            return res.status(404).json({
                success: false,
                message: "Selected farm was not found for this farmer.",
            });
        }

        const duration = Number(cropDurationDays || 120);
        const cropArea = Number(area);
        const seedQuantity =
            seedQuantityKg === "" || seedQuantityKg == null
                ? null
                : Number(seedQuantityKg);

        if (
            !Number.isFinite(cropArea) ||
            cropArea <= 0 ||
            !Number.isFinite(duration) ||
            duration < 1 ||
            duration > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Please check the crop area and duration.",
            });
        }

        const sowing = new Date(sowingDate);
        const harvest = new Date(expectedHarvestDate);

        if (
            Number.isNaN(sowing.getTime()) ||
            Number.isNaN(harvest.getTime()) ||
            harvest < sowing
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid sowing and harvest dates.",
            });
        }

        const calendarTasks = generateCropTasks(
            sowingDate,
            expectedHarvestDate,
            duration
        );

        const crop = await Crop.create({
            cropId: `CRP-${Date.now()}`,
            farmer: farmerId,
            farm: farm._id,
            cropType: cropType.trim(),
            season,
            seedVariety,
            seedBrand,
            seedSource,
            sowingMethod,
            sowingDate: sowing,
            expectedHarvestDate: harvest,
            cropDurationDays: duration,
            area: cropArea,
            areaUnit,
            seedQuantityKg: seedQuantity,
            status: status || "planned",
            calendarTasks,
        });

        return res.status(201).json({
            success: true,
            message: "Crop added successfully.",
            crop,
        });
    } catch (error) {
        console.error("Create crop error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create crop.",
        });
    }
});

export default router;
