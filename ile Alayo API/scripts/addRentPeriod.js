// Run once with:  npm run fix-rent-period
// Older listings were made before rent periods existed. This marks them all as
// "per year" and works out their yearly rent, so price search and sorting include them.
require("dotenv").config()
require("dns").setServers(["8.8.8.8", "1.1.1.1"])
const mongoose = require("mongoose")
const connectDB = require("../db")
const ListingModel = require("../models/listing.model")

const fixRentPeriod = async () => {
    await connectDB()

    // Only listings that don't have a yearly rent yet
    const listings = await ListingModel.find({ yearlyRent: { $exists: false } })
    console.log(`Found ${listings.length} listing(s) to update`)

    for (let i = 0; i < listings.length; i++) {
        listings[i].rentPeriod = "year"
        listings[i].minStay = 1
        await listings[i].save() // saving works out the yearly rent and the total again
        console.log(`Updated: ${listings[i].title}`)
    }

    console.log("Done")
    await mongoose.disconnect()
}

fixRentPeriod().catch((error) => {
    console.log(error)
    process.exit(1)
})
