const mongoose = require("mongoose");
const UserModel = require("../models/user.model");
const ListingModel = require("../models/listing.model");
const ReportModel = require("../models/report.model");
const runDailyJob = require("../jobs/daily.job")
const { sendListingHiddenEmail, sendAccountSuspendedEmail } = require("../utils/mailer")

const REASONS = ["fake-listing", "already-rented", "wrong-price-or-fees", "wrong-location", "asked-for-payment-before-viewing", "other"]
const SUSPENDED_REASON = "Landlord account suspended"

// Makes typed text safe to use inside a search pattern
const escapeText = (text) => {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// ======================================================
// RENTERS: report a listing
// ======================================================

// POST /listings/:id/report  { reason, details }
const reportListing = async (req, res) => {
    const { id } = req.params
    const { reason, details } = req.body
    try {
        if (!REASONS.includes(reason)) {
            return res.status(400).send({
                message: "Choose a reason"
            })
        }
        if (reason == "other" && (!details || details.trim().length < 10)) {
            return res.status(400).send({
                message: "Tell us a bit more (at least 10 characters)"
            })
        }
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({
                message: "Home not found"
            })
        }

        const listing = await ListingModel.findById(id)
        if (!listing) {
            return res.status(404).send({
                message: "Home not found"
            })
        }

        // Each renter can report a listing only once
        const already = await ReportModel.findOne({ listing: listing._id, reporter: req.user._id })
        if (already) {
            return res.status(400).send({
                message: "You've already reported this home. Our team will look into it."
            })
        }

        await ReportModel.create({
            listing: listing._id,
            reporter: req.user._id,
            reason: reason,
            details: details ? details.trim().slice(0, 1000) : ""
        })
        listing.reportsCount = listing.reportsCount + 1
        await listing.save()

        res.status(201).send({
            message: "Thanks for telling us. Our team will review this home."
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not send your report, try again"
        })
    }
}

// ======================================================
// ADMIN: overview
// ======================================================

// Numbers for the top of the admin page
const getStats = async (req, res) => {
    try {
        const renters = await UserModel.countDocuments({ role: "renter" })
        const landlords = await UserModel.countDocuments({ role: "landlord" })
        const pendingLandlords = await UserModel.countDocuments({ role: "landlord", landlordStatus: "pending" })
        const suspended = await UserModel.countDocuments({ suspended: true })

        const live = await ListingModel.countDocuments({ status: "active" })
        const rented = await ListingModel.countDocuments({ status: "rented" })
        const hidden = await ListingModel.countDocuments({ status: "hidden" })
        const openReports = await ReportModel.countDocuments({ status: "open" })

        res.status(200).send({
            message: "Stats fetched",
            data: { renters, landlords, pendingLandlords, suspended, live, rented, hidden, openReports }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load stats"
        })
    }
}

// Runs the 14-day expiry check now, instead of waiting for tomorrow morning
const runDailyJobNow = async (req, res) => {
    try {
        const result = await runDailyJob()
        res.status(200).send({
            message: `Done. ${result.expired} listing(s) expired, ${result.reminded} reminder email(s) sent.`,
            data: result
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Daily check failed"
        })
    }
}

// ======================================================
// ADMIN: reports
// ======================================================

// GET /admin/reports?status=open  (open, resolved or dismissed)
const getReports = async (req, res) => {
    let status = req.query.status || "open"
    if (status != "open" && status != "resolved" && status != "dismissed") status = "open"
    try {
        const reports = await ReportModel.find({ status: status })
            .sort({ createdAt: status == "open" ? 1 : -1 }) // open: oldest first
            .limit(200)
            .populate("reporter", "firstname lastname email")
            .populate({
                path: "listing",
                select: "title images status hiddenReason reportsCount area state landlord",
                populate: { path: "landlord", select: "firstname lastname email suspended" }
            })

        res.status(200).send({
            message: "Reports fetched",
            data: reports
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load reports"
        })
    }
}

// Closes one report without action ("this listing is fine")
const dismissReport = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "Report not found" })
        }
        const report = await ReportModel.findById(id)
        if (!report || report.status != "open") {
            return res.status(404).send({ message: "This report is already closed" })
        }

        report.status = "dismissed"
        report.resolution = req.body.note ? req.body.note.trim() : "No problem found"
        report.resolvedBy = req.user._id
        report.resolvedAt = new Date()
        await report.save()

        res.status(200).send({ message: "Report dismissed" })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not dismiss, try again" })
    }
}

// ======================================================
// ADMIN: listings
// ======================================================

// GET /admin/listings?status=active&q=lekki  (every listing, any status)
const getAllListings = async (req, res) => {
    const { status, q } = req.query
    try {
        let filter = {}
        if (status) filter.status = status
        if (q && q.trim()) {
            const pattern = new RegExp(escapeText(q.trim()), "i")
            filter.$or = [{ title: pattern }, { area: pattern }, { city: pattern }, { state: pattern }]
        }

        const listings = await ListingModel.find(filter)
            .sort({ reportsCount: -1, createdAt: -1 }) // most reported first
            .limit(100)
            .populate("landlord", "firstname lastname email suspended")

        res.status(200).send({
            message: "Listings fetched",
            data: listings
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not load listings" })
    }
}

// Hides a listing from renters. Every open report on it is closed as "resolved".
const hideListing = async (req, res) => {
    const { id } = req.params
    const { reason } = req.body
    try {
        if (!reason || reason.trim().length < 5) {
            return res.status(400).send({ message: "Write a reason the landlord will understand" })
        }
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "Listing not found" })
        }

        const listing = await ListingModel.findById(id).populate("landlord", "firstname email")
        if (!listing) {
            return res.status(404).send({ message: "Listing not found" })
        }

        listing.status = "hidden"
        listing.hiddenReason = reason.trim()
        await listing.save()

        await ReportModel.updateMany(
            { listing: listing._id, status: "open" },
            { status: "resolved", resolution: `Listing hidden: ${reason.trim()}`, resolvedBy: req.user._id, resolvedAt: new Date() }
        )

        try {
            if (listing.landlord) await sendListingHiddenEmail(listing.landlord, listing, reason.trim())
        } catch (error) {
            console.log("Hidden email failed:", error.message || error);
        }

        res.status(200).send({ message: "Listing hidden. The landlord has been emailed." })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not hide, try again" })
    }
}

// Brings a hidden listing back. It goes live again if it can, otherwise to the landlord's drafts.
const restoreListing = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "Listing not found" })
        }
        const listing = await ListingModel.findById(id).populate("landlord", "landlordStatus suspended")
        if (!listing || listing.status != "hidden") {
            return res.status(404).send({ message: "This listing isn't hidden" })
        }
        if (listing.landlord && listing.landlord.suspended) {
            return res.status(400).send({ message: "The landlord is suspended. Unsuspend them first." })
        }

        const canGoLive = listing.landlord && listing.landlord.landlordStatus == "approved" && listing.images.length >= 3
        if (canGoLive) {
            listing.status = "active"
            listing.lastConfirmedAt = new Date() // fresh 14 days
            listing.reminderSentAt = undefined
        } else {
            listing.status = "draft"
        }
        listing.hiddenReason = undefined
        await listing.save()

        res.status(200).send({
            message: canGoLive ? "Listing restored and live again" : "Listing restored to the landlord's drafts"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not restore, try again" })
    }
}

// ======================================================
// ADMIN: users
// ======================================================

// GET /admin/users?role=landlord&q=kola
const getUsers = async (req, res) => {
    const { role, q } = req.query
    try {
        let filter = {}
        if (role == "renter" || role == "landlord" || role == "admin") filter.role = role
        if (req.query.suspended == "true") filter.suspended = true
        if (q && q.trim()) {
            const pattern = new RegExp(escapeText(q.trim()), "i")
            filter.$or = [{ firstname: pattern }, { lastname: pattern }, { email: pattern }, { phone: pattern }]
        }

        const users = await UserModel.find(filter)
            .sort({ createdAt: -1 })
            .limit(100)
            .select("firstname lastname email phone role photo emailVerified landlordStatus suspended createdAt")

        res.status(200).send({
            message: "Users fetched",
            data: users
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not load users" })
    }
}

// Suspends an account: they can't log in, and a landlord's live listings are hidden
const suspendUser = async (req, res) => {
    const { id } = req.params
    const { reason } = req.body
    try {
        if (!reason || reason.trim().length < 5) {
            return res.status(400).send({ message: "Write a reason for the suspension" })
        }
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "User not found" })
        }
        const user = await UserModel.findById(id)
        if (!user) {
            return res.status(404).send({ message: "User not found" })
        }
        if (user.role == "admin") {
            return res.status(400).send({ message: "Admin accounts can't be suspended here" })
        }

        user.suspended = true
        await user.save()

        // Take the landlord's homes off the site (marked so we can bring them back later)
        let hiddenCount = 0
        if (user.role == "landlord") {
            const result = await ListingModel.updateMany(
                { landlord: user._id, status: "active" },
                { status: "hidden", hiddenReason: SUSPENDED_REASON }
            )
            hiddenCount = result.modifiedCount
        }

        try {
            await sendAccountSuspendedEmail(user, reason.trim())
        } catch (error) {
            console.log("Suspension email failed:", error.message || error);
        }

        res.status(200).send({
            message: hiddenCount > 0
                ? `${user.firstname} is suspended and ${hiddenCount} listing(s) were hidden.`
                : `${user.firstname} is suspended.`
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not suspend, try again" })
    }
}

// Lifts a suspension. Listings hidden because of it go live again.
const unsuspendUser = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "User not found" })
        }
        const user = await UserModel.findById(id)
        if (!user) {
            return res.status(404).send({ message: "User not found" })
        }

        user.suspended = false
        await user.save()

        let restoredCount = 0
        if (user.role == "landlord") {
            const result = await ListingModel.updateMany(
                { landlord: user._id, status: "hidden", hiddenReason: SUSPENDED_REASON },
                { status: "active", lastConfirmedAt: new Date(), $unset: { hiddenReason: 1, reminderSentAt: 1 } }
            )
            restoredCount = result.modifiedCount
        }

        res.status(200).send({
            message: restoredCount > 0
                ? `${user.firstname} can log in again and ${restoredCount} listing(s) are live again.`
                : `${user.firstname} can log in again.`
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not unsuspend, try again" })
    }
}

module.exports = {
    reportListing,
    getStats,
    runDailyJobNow,
    getReports,
    dismissReport,
    getAllListings,
    hideListing,
    restoreListing,
    getUsers,
    suspendUser,
    unsuspendUser
}
