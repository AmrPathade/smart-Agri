import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
    {
        village: { type: String, trim: true, maxlength: 100 },
        district: { type: String, trim: true, maxlength: 100 },
        state: { type: String, trim: true, maxlength: 100 },
        preferredLanguage: {
            type: String,
            enum: ["Hindi", "Marathi", "English"],
        },

        businessName: { type: String, trim: true, maxlength: 150 },
        buyerType: {
            type: String,
            enum: [
                "individual",
                "retailer",
                "wholesaler",
                "processor",
                "restaurant",
            ],
        },

        address: { type: String, trim: true, maxlength: 300 },
        city: { type: String, trim: true, maxlength: 100 },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
        },
        farmerId: {
            type: String,
            unique: true,
            sparse: true,
        },

        mobile: {
            type: String,
            required: true,
            match: /^[6-9]\d{9}$/,
        },

        // Never store the original password here.
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },

        role: {
            type: String,
            required: true,
            enum: ["farmer", "buyer", "transport"],
        },

        profile: {
            type: profileSchema,
            default: () => ({}),
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const User = mongoose.model("User", userSchema);

export default User;