const ListingModel = require("../models/listing.model")
const { sendExpiryReminderEmail } = require("../utils/mailer")

const ONE_DAY = 24 * 60 * 60 * 1000

// Runs once a day (Vercel Cron calls /api/v1/cron/daily)
const runDailyJob = async () => {
    const now = new Date()

    // 1. Hide listings that haven't been confirmed for 14 days
    const fourteenDaysAgo = new Date(now.getTime() - 14 * ONE_DAY)
    const expired = await ListingModel.updateMany(
        { status: "active", lastConfirmedAt: { $lt: fourteenDaysAgo } },
        { status: "expired" }
    )

    // 2. Remind landlords 2 days before (listings last confirmed 12+ days ago)
    const twelveDaysAgo = new Date(now.getTime() - 12 * ONE_DAY)
    const listings = await ListingModel.find({
        status: "active",
        lastConfirmedAt: { $lt: twelveDaysAgo }
    }).populate("landlord", "firstname email")

    let remindedCount = 0
    for (const listing of listings) {
        // Skip if we already reminded them since they last confirmed
        const alreadyReminded = listing.reminderSentAt && listing.reminderSentAt > listing.lastConfirmedAt
        if (alreadyReminded || !listing.landlord) {
            continue
        }

        await sendExpiryReminderEmail(listing.landlord, listing)
        listing.reminderSentAt = now
        await listing.save()
        remindedCount = remindedCount + 1
    }

    return { expired: expired.modifiedCount, reminded: remindedCount }
}

module.exports = runDailyJob
