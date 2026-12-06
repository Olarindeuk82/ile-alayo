const express = require("express");
const { authorizeChannel } = require("../controllers/pusher.controller");
const { verifyAuth } = require("../middleware/auth.middleware");
const router = express.Router();

router.post("/auth", verifyAuth, authorizeChannel)

module.exports = router
