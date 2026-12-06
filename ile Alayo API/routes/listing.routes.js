const express = require("express");
const {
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
} = require("../controllers/listing.controller");
const { reportListing } = require("../controllers/admin.controller");
const { verifyAuth, checkRole, checkEmailVerified, checkApprovedLandlord } = require("../middleware/auth.middleware");
const router = express.Router();

// ---------- PUBLIC: anyone can search and view live listings ----------
router.get("/", searchListings)

// ---------- LANDLORD: managing their own listings ----------

// Landlords must confirm their email before adding listings
router.post("/images", verifyAuth, checkRole("landlord"), checkEmailVerified, uploadListingImage)
router.post("/", verifyAuth, checkRole("landlord"), checkEmailVerified, createListing)

router.get("/mine", verifyAuth, checkRole("landlord"), getMyListings)
router.get("/mine/:id", verifyAuth, checkRole("landlord"), getMyListing)

router.put("/:id", verifyAuth, checkRole("landlord"), checkEmailVerified, updateListing)
router.delete("/:id", verifyAuth, checkRole("landlord"), deleteListing)

// Only admin-approved landlords can make a listing live
router.post("/:id/publish", verifyAuth, checkRole("landlord"), checkEmailVerified, checkApprovedLandlord, publishListing)
router.post("/:id/unpublish", verifyAuth, checkRole("landlord"), unpublishListing)
router.post("/:id/confirm", verifyAuth, checkRole("landlord"), confirmListing)
router.post("/:id/rented", verifyAuth, checkRole("landlord"), markRented)

// Renters can report a listing (scam, already rented, wrong price...)
router.post("/:id/report", verifyAuth, checkRole("renter"), reportListing)

// Must stay BELOW "/mine", otherwise "/mine" would be treated as a listing id
router.get("/:id", getListing)

module.exports = router
