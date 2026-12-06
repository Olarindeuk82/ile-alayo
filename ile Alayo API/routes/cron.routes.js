const express = require("express");
const runDailyJob = require("../jobs/daily.job");
const router = express.Router();

// Vercel calls this once a day and sends "Authorization: Bearer <CRON_SECRET>"
router.get("/daily", async (req, res) => {
    if (req.headers["authorization"] != `Bearer ${process.env.CRON_SECRET}`) {
        return res.status(401).send({
            message: "Not allowed"
        })
    }

    try {
        const result = await runDailyJob()
        res.status(200).send({
            message: "Daily job done",
            data: result
        })
    } catch (error) {
        console.log(error);
        res.status(500).send({
            message: "Daily job failed"
        })
    }
})

module.exports = router
