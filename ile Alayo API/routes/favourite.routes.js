const express = require("express");
const {
    getFavouriteIds,
    getFavourites,
    saveFavourite,
    removeFavourite
} = require("../controllers/favourite.controller");
const { verifyAuth, checkRole } = require("../middleware/auth.middleware");
const router = express.Router();

// Saved homes are for renters only
router.get("/", verifyAuth, checkRole("renter"), getFavourites)
router.get("/ids", verifyAuth, checkRole("renter"), getFavouriteIds)
router.post("/:listingId", verifyAuth, checkRole("renter"), saveFavourite)
router.delete("/:listingId", verifyAuth, checkRole("renter"), removeFavourite)

module.exports = router
