const ListingModel = require("../models/listing.model");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;
const { blurLocation } = require("../utils/location")
const { RENT_PERIODS, PERIODS_IN_A_YEAR } = require("../utils/rentPeriods")
const ConversationModel = require("../models/conversation.model");
const ReportModel = require("../models/report.model");
const { saveAndDeliver } = require("./chat.controller")

cloudinary.config({
    api_key: process.env.CLOUD_API_KEY,
    cloud_name: process.env.CLOUD_API_NAME,
    api_secret: process.env.CLOUD_API_SECRET
})

const TYPES = ["single-room", "self-contain", "mini-flat", "flat", "duplex", "bungalow", "terrace", "serviced-apartment"]
const MAX_PHOTOS = 10
const MIN_PHOTOS_TO_PUBLISH = 3

// ---------- small helpers ----------

// Turns "1,500,000" or "1500000" into 1500000. Empty becomes 0.
const toNumber = (value) => {
    if (value === undefined || value === null || value === "") return 0
    return Number(String(value).replace(/,/g, ""))
}

// Checks the form data. Returns an error message, or "" when everything is fine.
const checkListingData = (body) => {
    if (!body.title || body.title.trim().length < 10) {
        return "Title must be at least 10 characters"
    }
    if (!body.description || body.description.trim().length < 30) {
        return "Description must be at least 30 characters"
    }
    if (!TYPES.includes(body.type)) {
        return "Choose a property type"
    }

    if (!RENT_PERIODS.includes(body.rentPeriod)) {
        return "Choose how often rent is paid (year, month, week or night)"
    }
    const rent = toNumber(body.rent)
    if (body.rentPeriod == "year" && (isNaN(rent) || rent < 10000)) {
        return "Enter the yearly rent in Naira"
    }
    if (isNaN(rent) || rent < 1000) {
        return `Enter the rent per ${body.rentPeriod} in Naira`
    }
    if (body.rentPeriod != "year") {
        const minStay = toNumber(body.minStay)
        if (isNaN(minStay) || minStay < 1 || minStay > 365) {
            return `Enter the minimum stay in ${body.rentPeriod}s`
        }
    }

    const bedrooms = toNumber(body.bedrooms)
    const bathrooms = toNumber(body.bathrooms)
    if (isNaN(bedrooms) || bedrooms < 0 || bedrooms > 20) {
        return "Enter the number of bedrooms"
    }
    if (isNaN(bathrooms) || bathrooms < 0 || bathrooms > 20) {
        return "Enter the number of bathrooms"
    }

    const fees = body.fees || {}
    const feeNames = ["caution", "agreement", "agency", "inspection"]
    for (let i = 0; i < feeNames.length; i++) {
        const fee = toNumber(fees[feeNames[i]])
        if (isNaN(fee) || fee < 0) {
            return `Enter a valid ${feeNames[i]} fee, or leave it empty`
        }
    }

    if (!body.state || !body.city || !body.area) {
        return "Enter the state, city and area"
    }
    if (!body.address || body.address.trim().length < 5) {
        return "Enter the full address (only shown to renters who message you)"
    }

    // The pin must be inside Nigeria (roughly)
    const latitude = Number(body.latitude)
    const longitude = Number(body.longitude)
    if (isNaN(latitude) || isNaN(longitude) || latitude < 4 || latitude > 14 || longitude < 2.5 || longitude > 15) {
        return "Drop a pin on the map to show where the property is"
    }

    // Photos must be ones uploaded through our own API
    const images = body.images || []
    if (images.length > MAX_PHOTOS) {
        return `You can add up to ${MAX_PHOTOS} photos`
    }
    for (let i = 0; i < images.length; i++) {
        const image = images[i]
        if (!image.public_id || !image.public_id.startsWith("ile-alayo/listings/") || !image.secure_url || !image.secure_url.startsWith("https://res.cloudinary.com/")) {
            return "One of the photos is not valid, please upload it again"
        }
    }

    return ""
}

// Copies the form data onto a listing (used for both create and edit)
const fillListing = (listing, body) => {
    listing.title = body.title.trim()
    listing.description = body.description.trim()
    listing.type = body.type
    listing.rent = toNumber(body.rent)
    listing.rentPeriod = body.rentPeriod
    // Yearly rent is always 1 year; other periods have a minimum stay
    if (body.rentPeriod == "year") {
        listing.minStay = 1
    } else {
        listing.minStay = toNumber(body.minStay)
    }
    listing.bedrooms = toNumber(body.bedrooms)
    listing.bathrooms = toNumber(body.bathrooms)

    const fees = body.fees || {}
    listing.fees = {
        caution: toNumber(fees.caution),
        agreement: toNumber(fees.agreement),
        agency: toNumber(fees.agency),
        inspection: toNumber(fees.inspection)
    }

    listing.state = body.state
    listing.city = body.city.trim()
    listing.area = body.area.trim()
    listing.address = body.address.trim()

    // Only move the public pin when the real pin has changed
    const longitude = Number(body.longitude)
    const latitude = Number(body.latitude)
    const oldCoordinates = listing.location ? listing.location.coordinates : []
    const pinMoved = oldCoordinates[0] != longitude || oldCoordinates[1] != latitude
    if (pinMoved) {
        listing.location = { type: "Point", coordinates: [longitude, latitude] }
        listing.approxLocation = { type: "Point", coordinates: blurLocation(longitude, latitude) }
    }

    listing.images = body.images || []
}

// Finds a listing that belongs to the logged-in landlord (with the private address and pin)
const findOwnListing = async (req) => {
    const listing = await ListingModel.findById(req.params.id).select("+address +location")
    if (!listing || listing.landlord.toString() != req.user._id.toString()) {
        return null
    }
    return listing
}

// Days left before an active listing is hidden (14 days after last confirm)
const daysLeft = (listing) => {
    if (listing.status != "active" || !listing.lastConfirmedAt) return null
    const expiresAt = listing.lastConfirmedAt.getTime() + 14 * 24 * 60 * 60 * 1000
    const left = Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000))
    return left < 0 ? 0 : left
}

// ---------- controllers ----------

// Uploads ONE photo and sends back its link. The form keeps the list of photos,
// and they're saved to the listing when the landlord clicks Save.
const uploadListingImage = async (req, res) => {
    const { file } = req.body
    try {
        if (!file || !file.startsWith("data:image/")) {
            return res.status(400).send({
                message: "Choose a photo"
            })
        }
        if (file.length > 4 * 1024 * 1024) {
            return res.status(400).send({
                message: "Photo is too big"
            })
        }

        const image = await cloudinary.uploader.upload(file, {
            resource_type: "image",
            folder: "ile-alayo/listings"
        })

        res.status(200).send({
            message: "Photo uploaded",
            data: {
                public_id: image.public_id,
                secure_url: image.secure_url
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Photo upload failed, try again"
        })
    }
}

// New listings always start as a draft. Publishing is a separate step.
const createListing = async (req, res) => {
    try {
        const problem = checkListingData(req.body)
        if (problem) {
            return res.status(400).send({
                message: problem
            })
        }

        const listing = new ListingModel({ landlord: req.user._id, status: "draft" })
        fillListing(listing, req.body)
        await listing.save()

        res.status(201).send({
            message: "Listing saved as a draft",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not save the listing"
        })
    }
}

const updateListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }

        const problem = checkListingData(req.body)
        if (problem) {
            return res.status(400).send({
                message: problem
            })
        }

        // Photos the landlord removed get deleted from Cloudinary
        const newImages = req.body.images || []
        for (let i = 0; i < listing.images.length; i++) {
            let stillUsed = false
            for (let j = 0; j < newImages.length; j++) {
                if (newImages[j].public_id == listing.images[i].public_id) stillUsed = true
            }
            if (!stillUsed) {
                await cloudinary.uploader.destroy(listing.images[i].public_id)
            }
        }

        fillListing(listing, req.body)

        // An active listing can't drop below the minimum number of photos
        if (listing.status == "active" && listing.images.length < MIN_PHOTOS_TO_PUBLISH) {
            return res.status(400).send({
                message: `A live listing needs at least ${MIN_PHOTOS_TO_PUBLISH} photos`
            })
        }

        await listing.save()

        res.status(200).send({
            message: "Changes saved",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not save your changes"
        })
    }
}

// All of the landlord's listings, newest first
const getMyListings = async (req, res) => {
    try {
        const listings = await ListingModel.find({ landlord: req.user._id }).sort({ createdAt: -1 })

        // Reports the admin hasn't dealt with yet. Once a report is resolved or
        // dismissed, it stops showing on the landlord's listing.
        let listingIds = []
        for (let i = 0; i < listings.length; i++) {
            listingIds.push(listings[i]._id)
        }
        const openReports = await ReportModel.find({ listing: { $in: listingIds }, status: "open" }).select("listing")

        let list = []
        for (let i = 0; i < listings.length; i++) {
            const listing = listings[i].toObject()
            listing.daysLeft = daysLeft(listings[i])

            let count = 0
            for (let j = 0; j < openReports.length; j++) {
                if (String(openReports[j].listing) == String(listings[i]._id)) count = count + 1
            }
            listing.openReports = count

            list.push(listing)
        }

        res.status(200).send({
            message: "Listings fetched",
            data: list
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load your listings"
        })
    }
}

// One listing for the edit form (includes the real address and pin)
const getMyListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }
        res.status(200).send({
            message: "Listing fetched",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load the listing"
        })
    }
}

// Makes a listing visible to renters (approved landlords only, checked in the route)
const publishListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }
        if (listing.status == "hidden") {
            return res.status(400).send({
                message: "Our team hid this listing. Contact support to bring it back."
            })
        }
        if (listing.images.length < MIN_PHOTOS_TO_PUBLISH) {
            return res.status(400).send({
                message: `Add at least ${MIN_PHOTOS_TO_PUBLISH} photos before publishing`
            })
        }

        // A home coming back after being rented shows as new again
        if (!listing.publishedAt || listing.status == "rented") {
            listing.publishedAt = new Date()
        }
        listing.status = "active"
        listing.rentedAt = undefined
        listing.lastConfirmedAt = new Date() // the 14 day countdown starts now
        listing.reminderSentAt = undefined
        await listing.save()

        res.status(200).send({
            message: "Your listing is live",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not publish, try again"
        })
    }
}

// Takes a listing off the site but keeps it as a draft
const unpublishListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }
        if (listing.status == "hidden") {
            return res.status(400).send({
                message: "Our team hid this listing"
            })
        }

        listing.status = "draft"
        await listing.save()

        res.status(200).send({
            message: "Listing moved to drafts",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not unpublish, try again"
        })
    }
}

// "Still available": restarts the 14 day countdown (and brings back expired listings)
const confirmListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }
        if (listing.status != "active" && listing.status != "expired") {
            return res.status(400).send({
                message: "Only live or expired listings can be confirmed"
            })
        }
        if (req.user.landlordStatus != "approved") {
            return res.status(403).send({
                message: "Your landlord account must be verified"
            })
        }

        listing.status = "active"
        listing.lastConfirmedAt = new Date()
        listing.reminderSentAt = undefined
        await listing.save()

        res.status(200).send({
            message: "Thanks! Your listing stays live for another 14 days",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not confirm, try again"
        })
    }
}

// "Mark as rented": takes the home off the site and tells everyone who messaged about it
const markRented = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }
        if (listing.status != "active" && listing.status != "expired") {
            return res.status(400).send({
                message: "Only live or expired listings can be marked as rented"
            })
        }

        listing.status = "rented"
        listing.rentedAt = new Date()
        await listing.save()

        // Send a short note in every chat about this home, so renters aren't left waiting
        const conversations = await ConversationModel.find({ listing: listing._id })
        for (let i = 0; i < conversations.length; i++) {
            try {
                await saveAndDeliver(conversations[i], req.user, "This home has now been rented out. Thank you for your interest!")
            } catch (error) {
                console.log("Could not notify chat:", error.message || error);
            }
        }

        res.status(200).send({
            message: conversations.length > 0
                ? `Marked as rented. We let ${conversations.length} renter(s) know.`
                : "Marked as rented",
            data: listing
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not update, try again"
        })
    }
}

const deleteListing = async (req, res) => {
    try {
        const listing = await findOwnListing(req)
        if (!listing) {
            return res.status(404).send({
                message: "Listing not found"
            })
        }

        // Delete its photos from Cloudinary too
        for (let i = 0; i < listing.images.length; i++) {
            await cloudinary.uploader.destroy(listing.images[i].public_id)
        }

        await ListingModel.findByIdAndDelete(listing._id)

        res.status(200).send({
            message: "Listing deleted"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not delete, try again"
        })
    }
}

// ======================================================
// PUBLIC: search and listing details (no login needed)
// ======================================================

// Makes typed text safe to use inside a search pattern, e.g. "Lekki (Phase 1)"
const escapeText = (text) => {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// What renters are allowed to see. Never the real address, pin or phone number.
const publicListing = (listing) => {
    let landlord = null
    if (listing.landlord) {
        landlord = {
            id: listing.landlord._id,
            // first name and the first letter of the last name, e.g. "Kolawole O."
            name: `${listing.landlord.firstname} ${listing.landlord.lastname ? listing.landlord.lastname[0] + "." : ""}`,
            photo: listing.landlord.photo ? listing.landlord.photo.secure_url : "",
            verified: listing.landlord.landlordStatus == "approved",
            memberSince: listing.landlord.createdAt
        }
    }

    return {
        _id: listing._id,
        title: listing.title,
        description: listing.description,
        type: listing.type,
        bedrooms: listing.bedrooms,
        bathrooms: listing.bathrooms,
        rent: listing.rent,
        rentPeriod: listing.rentPeriod || "year",
        minStay: listing.minStay || 1,
        fees: listing.fees,
        totalUpfront: listing.totalUpfront,
        state: listing.state,
        city: listing.city,
        area: listing.area,
        approxLocation: listing.approxLocation, // already moved a few hundred metres away
        images: listing.images,
        publishedAt: listing.publishedAt,
        landlord: landlord
    }
}

// GET /listings?state=Lagos&type=flat&minPrice=500000&maxPrice=2000000&per=year&bedrooms=2&q=lekki&sort=newest&page=1
// "per" says what the prices are per: year (default), month, week or night
const searchListings = async (req, res) => {
    const { state, type, minPrice, maxPrice, bedrooms, q, sort } = req.query
    let per = req.query.per
    if (!RENT_PERIODS.includes(per)) per = "year"

    let page = Number(req.query.page) || 1
    if (page < 1) page = 1
    // The map asks for more at once (up to 100), the list shows 12 per page
    let limit = Number(req.query.limit) || 12
    if (limit > 100) limit = 100

    try {
        // Renters only ever see live listings
        let filter = { status: "active" }

        if (state) {
            filter.state = state
        }
        if (type && TYPES.includes(type)) {
            filter.type = type
        }

        // Price range. We turn the typed prices into yearly amounts and compare them
        // with each home's yearly rent, so ₦150,000 a week and ₦7.8m a year match fairly.
        const min = toNumber(minPrice) * PERIODS_IN_A_YEAR[per]
        const max = toNumber(maxPrice) * PERIODS_IN_A_YEAR[per]
        if (min > 0 || max > 0) {
            filter.yearlyRent = {}
            if (min > 0) filter.yearlyRent.$gte = min
            if (max > 0) filter.yearlyRent.$lte = max
        }

        // "2" means 2 bedrooms or more
        const beds = toNumber(bedrooms)
        if (beds > 0) {
            filter.bedrooms = { $gte: beds }
        }

        // Typed area/keyword: look in the area, city, state and title (capital letters don't matter)
        if (q && q.trim()) {
            const pattern = new RegExp(escapeText(q.trim()), "i")
            filter.$or = [{ area: pattern }, { city: pattern }, { state: pattern }, { title: pattern }]
        }

        let sortBy = { publishedAt: -1 } // newest first
        if (sort == "price_low") sortBy = { yearlyRent: 1 }
        if (sort == "price_high") sortBy = { yearlyRent: -1 }

        const total = await ListingModel.countDocuments(filter)
        const listings = await ListingModel.find(filter)
            .sort(sortBy)
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("landlord", "firstname lastname photo landlordStatus createdAt")

        let results = []
        for (let i = 0; i < listings.length; i++) {
            results.push(publicListing(listings[i]))
        }

        res.status(200).send({
            message: "Listings fetched",
            data: {
                listings: results,
                total: total,
                page: page,
                pages: Math.ceil(total / limit)
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load homes, try again"
        })
    }
}

// GET /listings/:id — one live listing for the details page
const getListing = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({
                message: "This home doesn't exist"
            })
        }

        // Count the view and get the listing in one go
        const listing = await ListingModel.findOneAndUpdate(
            { _id: id, status: "active" },
            { $inc: { views: 1 } },
            { returnDocument: "after" } // send back the listing after the +1
        ).populate("landlord", "firstname lastname photo landlordStatus createdAt")

        if (!listing) {
            return res.status(404).send({
                message: "This home is no longer available"
            })
        }

        res.status(200).send({
            message: "Listing fetched",
            data: publicListing(listing)
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load this home"
        })
    }
}

module.exports = {
    publicListing,
    searchListings,
    getListing,
    uploadListingImage,
    createListing,
    updateListing,
    getMyListings,
    getMyListing,
    publishListing,
    unpublishListing,
    confirmListing,
    markRented,
    deleteListing
}
