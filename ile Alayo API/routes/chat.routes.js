const express = require("express");
const {
    startConversation,
    getConversations,
    getUnreadCount,
    getConversation,
    sendMessage,
    markRead
} = require("../controllers/chat.controller");
const { verifyAuth, checkRole, checkEmailVerified } = require("../middleware/auth.middleware");
const router = express.Router();

// Renters start a chat from a listing page (email must be confirmed)
router.post("/", verifyAuth, checkRole("renter"), checkEmailVerified, startConversation)

// Both renters and landlords can read and reply
router.get("/", verifyAuth, checkRole("renter", "landlord"), getConversations)
router.get("/unread-count", verifyAuth, checkRole("renter", "landlord"), getUnreadCount)
router.get("/:id", verifyAuth, checkRole("renter", "landlord"), getConversation)
router.post("/:id/messages", verifyAuth, checkRole("renter", "landlord"), checkEmailVerified, sendMessage)
router.post("/:id/read", verifyAuth, checkRole("renter", "landlord"), markRead)

module.exports = router
