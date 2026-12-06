// Creates an admin account (admins can't sign up through the app).
// Run:  npm run create-admin -- "Firstname" "Lastname" admin@email.com "StrongPass123"
require("dotenv").config()
require("dns").setServers(["8.8.8.8", "1.1.1.1"])
const mongoose = require("mongoose")
const bcryptjs = require("bcryptjs")
const connectDB = require("../db")
const UserModel = require("../models/user.model")

const createAdmin = async () => {
    const firstname = process.argv[2]
    const lastname = process.argv[3]
    const email = process.argv[4]
    const password = process.argv[5]

    if (!firstname || !lastname || !email || !password) {
        console.log('Usage: npm run create-admin -- "Firstname" "Lastname" email password')
        process.exit(1)
    }

    await connectDB()

    const existingUser = await UserModel.findOne({ email: email.toLowerCase() })
    if (existingUser) {
        existingUser.role = "admin"
        existingUser.emailVerified = true
        existingUser.onboardingComplete = true
        await existingUser.save()
        console.log(`${email} is now an admin`)
    } else {
        const saltround = await bcryptjs.genSalt(10)
        const hashedPassword = await bcryptjs.hash(password, saltround)
        await UserModel.create({
            firstname,
            lastname,
            email,
            password: hashedPassword,
            role: "admin",
            emailVerified: true,
            onboardingComplete: true
        })
        console.log(`Admin ${email} created`)
    }

    await mongoose.disconnect()
}

createAdmin()
