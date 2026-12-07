const express = require("express");
const rateLimit = require("express-rate-limit");
const {
    registerUser,
    verifyEmail,
    resendVerification,
    loginUser,
    getMe,
    forgotPassword,
    resetPassword,
    completeOnboarding,
    updateProfile,
    changePassword
} = require("../controllers/user.controller");
const { verifyAuth } = require("../middleware/auth.middleware");
const router = express.Router();

// Allows only 10 tries every 15 minutes from the same IP (stops password guessing)
const limitTries = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { message: "Too many attempts. Try again in 15 minutes." }
})

router.post("/register", limitTries, registerUser)
router.post("/login", limitTries, loginUser)
router.get("/me", verifyAuth, getMe)

router.post("/verify-email", verifyEmail)
router.post("/resend-verification", limitTries, verifyAuth, resendVerification)
router.post("/forgot-password", limitTries, forgotPassword)
router.post("/reset-password", limitTries, resetPassword)

router.post("/onboarding", verifyAuth, completeOnboarding)

// Profile page
router.put("/profile", verifyAuth, updateProfile)
router.put("/change-password", limitTries, verifyAuth, changePassword)

module.exports = router
