const mongoose = require("mongoose");

const ReportSchema = new mongoose.Schema({
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "listing", required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    reason: {
        type: String,
        enum: ["fake-listing", "already-rented", "wrong-price-or-fees", "wrong-location", "asked-for-payment-before-viewing", "other"],
        required: true
    },
    details: { type: String, trim: true },

    // open, resolved or dismissed
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
    resolution: { type: String },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    resolvedAt: { type: Date }
}, { timestamps: true })

// A renter can report the same listing only once
ReportSchema.index({ listing: 1, reporter: 1 }, { unique: true })

const ReportModel = mongoose.models.report || mongoose.model("report", ReportSchema);

module.exports = ReportModel;
