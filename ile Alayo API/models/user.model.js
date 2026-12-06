const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    firstname: { type: String, required: true, trim: true },
    lastname: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },

    // renter, landlord or admin
    role: { type: String, enum: ["renter", "landlord", "admin"], default: "renter" },

    photo: {
        public_id: { type: String },
        secure_url: { type: String }
    },

    // Email verification
    emailVerified: { type: Boolean, default: false },
    emailToken: { type: String, select: false },
    emailTokenExpires: { type: Date, select: false },

    // Forgot password
    resetToken: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },

    // Becomes true after the user finishes the first-time setup screen
    onboardingComplete: { type: Boolean, default: false },

    // Landlord verification by admin: none, pending, approved or rejected
    // Only "approved" landlords can publish listings
    landlordStatus: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
    rejectionReason: { type: String },
    verificationSubmittedAt: { type: Date },
    reviewedAt: { type: Date },

    // ID card and proof of ownership (kept private on Cloudinary)
    verificationDocs: {
        type: [{
            kind: { type: String, enum: ["id", "ownership"] },
            public_id: { type: String },
            format: { type: String },
            uploadedAt: { type: Date, default: Date.now }
        }],
        select: false
    },

    // Listings a renter has saved
    favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: "listing" }],

    // Admin can suspend an account
    suspended: { type: Boolean, default: false }

}, { timestamps: true })

const UserModel = mongoose.models.user || mongoose.model("user", UserSchema);

module.exports = UserModel;
