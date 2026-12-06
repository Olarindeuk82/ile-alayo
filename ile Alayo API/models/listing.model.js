const mongoose = require("mongoose");
const { PERIODS_IN_A_YEAR } = require("../utils/rentPeriods")

// A map point. Coordinates are [longitude, latitude] (longitude first!)
const PointSchema = new mongoose.Schema({
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }
}, { _id: false })

const ListingSchema = new mongoose.Schema({
    landlord: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },

    // Money is in Naira. "rent" is the price for one rent period (a year, month, week or night).
    rent: { type: Number, required: true },
    rentPeriod: { type: String, enum: ["year", "month", "week", "night"], default: "year" },
    // The fewest periods a renter can book, e.g. 2 (weeks). Always 1 for yearly rent.
    minStay: { type: Number, default: 1 },
    // The rent worked out for a whole year, so homes with different periods can be
    // searched and sorted fairly (worked out before saving)
    yearlyRent: { type: Number },
    fees: {
        caution: { type: Number, default: 0 },
        agreement: { type: Number, default: 0 },
        agency: { type: Number, default: 0 },
        inspection: { type: Number, default: 0 }
    },
    // first payment (rent x minimum stay) + all the fees = what the renter pays to move in (worked out before saving)
    totalUpfront: { type: Number },

    type: { type: String, enum: ["single-room", "self-contain", "mini-flat", "flat", "duplex", "bungalow", "terrace", "serviced-apartment"], required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, default: 1 },

    state: { type: String, required: true },   // e.g. Lagos
    city: { type: String, required: true },    // e.g. Lekki
    area: { type: String, required: true },    // e.g. Lekki Phase 1

    // The real address and pin are hidden until a renter starts a chat
    address: { type: String, select: false },
    location: { type: PointSchema, required: true, select: false },
    // The public pin is moved a few hundred metres away from the real one
    approxLocation: { type: PointSchema, required: true },

    // Up to 10 photos
    images: [{
        public_id: { type: String },
        secure_url: { type: String }
    }],

    // draft, active, expired, rented or hidden
    status: { type: String, enum: ["draft", "active", "expired", "rented", "hidden"], default: "draft" },
    rentedAt: { type: Date },               // when the landlord marked it as rented
    publishedAt: { type: Date },
    lastConfirmedAt: { type: Date },        // the 14 day countdown starts from here
    reminderSentAt: { type: Date },         // when we last emailed "is it still available?"
    hiddenReason: { type: String },

    reportsCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 }

}, { timestamps: true })

// Indexes make searching faster
ListingSchema.index({ approxLocation: "2dsphere" })
ListingSchema.index({ status: 1, yearlyRent: 1 })
ListingSchema.index({ status: 1, type: 1, bedrooms: 1 })
ListingSchema.index({ status: 1, state: 1, area: 1 })

// Work out the yearly rent and the total before every save
ListingSchema.pre("save", function () {
    if (!this.rentPeriod) this.rentPeriod = "year"
    if (this.rentPeriod == "year" || !this.minStay || this.minStay < 1) this.minStay = 1

    this.yearlyRent = this.rent * PERIODS_IN_A_YEAR[this.rentPeriod]

    // The first payment covers the minimum stay, e.g. 2 weeks x ₦150,000
    let total = this.rent * this.minStay
    total = total + this.fees.caution
    total = total + this.fees.agreement
    total = total + this.fees.agency
    total = total + this.fees.inspection
    this.totalUpfront = total
})

const ListingModel = mongoose.models.listing || mongoose.model("listing", ListingSchema);

module.exports = ListingModel;
