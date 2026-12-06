const express = require("express");
const {
    getMyVerification,
    uploadDocument,
    submitVerification
} = require("../controllers/verification.controller");
const { verifyAuth, checkRole, checkEmailVerified } = require("../middleware/auth.middleware");
const router = express.Router();

// Every route here is for logged-in landlords only
router.get("/verification", verifyAuth, checkRole("landlord"), getMyVerification)
router.post("/verification/document", verifyAuth, checkRole("landlord"), uploadDocument)

// They must confirm their email before sending documents for review
router.post("/verification/submit", verifyAuth, checkRole("landlord"), checkEmailVerified, submitVerification)

module.exports = router
