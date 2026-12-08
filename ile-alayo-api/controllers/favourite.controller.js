const mongoose = require("mongoose");
const UserModel = require("../models/user.model");
const ListingModel = require("../models/listing.model");
const { publicListing } = require("./listing.controller")

const MAX_SAVED = 200

// Just the ids of saved homes, so the hearts on each card know if they should be filled
const getFavouriteIds = async (req, res) => {
    try {
        let ids = []
        for (let i = 0; i < req.user.favourites.length; i++) {
            ids.push(String(req.user.favourites[i]))
        }
        res.status(200).send({
            message: "Saved homes fetched",
            data: ids
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load your saved homes"
        })
    }
}

// The full saved homes, newest saved first
const getFavourites = async (req, res) => {
    try {
        const listings = await ListingModel.find({ _id: { $in: req.user.favourites } })
            .populate("landlord", "firstname lastname photo landlordStatus createdAt")

        // MongoDB doesn't keep the order, so they are put back in the order they were saved (newest first)
        let results = []
        for (let i = req.user.favourites.length - 1; i >= 0; i--) {
            for (let j = 0; j < listings.length; j++) {
                if (String(listings[j]._id) == String(req.user.favourites[i])) {
                    const listing = publicListing(listings[j])
                    // Saved homes can be rented out or taken down later
                    listing.available = listings[j].status == "active"
                    listing.rented = listings[j].status == "rented"
                    results.push(listing)
                }
            }
        }

        res.status(200).send({
            message: "Saved homes fetched",
            data: results
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load your saved homes"
        })
    }
}

const saveFavourite = async (req, res) => {
    const { listingId } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(listingId)) {
            return res.status(404).send({
                message: "Home not found"
            })
        }
        if (req.user.favourites.length >= MAX_SAVED) {
            return res.status(400).send({
                message: `You can save up to ${MAX_SAVED} homes. Remove some first.`
            })
        }

        const listing = await ListingModel.findOne({ _id: listingId, status: "active" })
        if (!listing) {
            return res.status(404).send({
                message: "This home is no longer available"
            })
        }

        // $addToSet only adds it if it isn't already saved
        await UserModel.findByIdAndUpdate(req.user._id, { $addToSet: { favourites: listing._id } })

        res.status(200).send({
            message: "Saved"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not save, try again"
        })
    }
}

const removeFavourite = async (req, res) => {
    const { listingId } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(listingId)) {
            return res.status(404).send({
                message: "Home not found"
            })
        }

        // $pull takes it out of the list
        await UserModel.findByIdAndUpdate(req.user._id, { $pull: { favourites: listingId } })

        res.status(200).send({
            message: "Removed from saved"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not remove, try again"
        })
    }
}

module.exports = {
    getFavouriteIds,
    getFavourites,
    saveFavourite,
    removeFavourite
}
