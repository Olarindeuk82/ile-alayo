const express = require("express");
const {
    getLandlords,
    getDocumentLink,
    approveLandlord,
    rejectLandlord
} = require("../controllers/verification.controller");
const {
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
} = require("../controllers/admin.controller");
const { verifyAuth, checkRole } = require("../middleware/auth.middleware");
const router = express.Router();

// Every route here is for admins only
router.get("/landlords", verifyAuth, checkRole("admin"), getLandlords)
router.get("/landlords/:userId/documents/:docId", verifyAuth, checkRole("admin"), getDocumentLink)
router.post("/landlords/:userId/approve", verifyAuth, checkRole("admin"), approveLandlord)
router.post("/landlords/:userId/reject", verifyAuth, checkRole("admin"), rejectLandlord)

// Overview
router.get("/stats", verifyAuth, checkRole("admin"), getStats)
router.post("/run-daily-job", verifyAuth, checkRole("admin"), runDailyJobNow)

// Reports from renters
router.get("/reports", verifyAuth, checkRole("admin"), getReports)
router.post("/reports/:id/dismiss", verifyAuth, checkRole("admin"), dismissReport)

// Listings
router.get("/listings", verifyAuth, checkRole("admin"), getAllListings)
router.post("/listings/:id/hide", verifyAuth, checkRole("admin"), hideListing)
router.post("/listings/:id/restore", verifyAuth, checkRole("admin"), restoreListing)

// Users
router.get("/users", verifyAuth, checkRole("admin"), getUsers)
router.post("/users/:id/suspend", verifyAuth, checkRole("admin"), suspendUser)
router.post("/users/:id/unsuspend", verifyAuth, checkRole("admin"), unsuspendUser)

module.exports = router
