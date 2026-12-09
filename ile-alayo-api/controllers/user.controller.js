const UserModel = require("../models/user.model");
const bcryptjs = require("bcryptjs");
const jwt = require("jsonwebtoken")
const crypto = require("crypto")
const cloudinary = require("cloudinary").v2;
const { sendVerifyEmail, sendResetEmail } = require("../utils/mailer")

cloudinary.config({
    api_key: process.env.CLOUD_API_KEY,
    cloud_name: process.env.CLOUD_API_NAME,
    api_secret: process.env.CLOUD_API_SECRET
})


// Creates the login token. It lasts 1 day, then the user logs in again.
const createToken = (user) => {
    return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1d" })
}

// Creates a random code for email links (verify email, reset password)
const createLinkCode = () => {
    return crypto.randomBytes(32).toString("hex")
}

// only a hashed copy of the link code is saved in the db,
// so even someone who reads the database can't use the links
const hashCode = (code) => {
    return crypto.createHash("sha256").update(code).digest("hex")
}

// What the React app is allowed to see about a user
const userData = (user) => {
    return {
        id: user._id,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
        phone: user.phone,
        role: user.role,
        photo: user.photo,
        emailVerified: user.emailVerified,
        onboardingComplete: user.onboardingComplete,
        landlordStatus: user.landlordStatus,
        rejectionReason: user.rejectionReason
    }
}

const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// At least 8 characters, a small letter, a capital letter, a number and a symbol
const isStrongPassword = (password) => {
    return password.length >= 8 &&
        /[a-z]/.test(password) &&
        /[A-Z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password)
}

const PASSWORD_MESSAGE = "Password needs 8+ characters, a capital letter, a small letter, a number and a symbol"

// Letters only (accents like Ọlá are fine), spaces, hyphens and apostrophes. At least 2 characters.
const isValidName = (name) => {
    return name.trim().length >= 2 && /^[\p{L}\p{M}' -]+$/u.test(name.trim())
}

// controllers

const registerUser = async (req, res) => {
    const { firstname, lastname, password, role } = req.body
    // remove spaces typed before or after the email
    const email = (req.body.email || "").trim().toLowerCase()
    try {
        if (!firstname || !lastname || !email || !password || !role) {
            return res.status(400).send({
                message: "All fields are required"
            })
        }
        if (!isValidName(firstname) || !isValidName(lastname)) {
            return res.status(400).send({
                message: "Names can only have letters, at least 2 characters"
            })
        }
        if (!isValidEmail(email)) {
            return res.status(400).send({
                message: "Enter a valid email address"
            })
        }
        if (!isStrongPassword(password)) {
            return res.status(400).send({
                message: PASSWORD_MESSAGE
            })
        }
        // People can only sign up as renter or landlord. Admins are created with a script.
        if (role != "renter" && role != "landlord") {
            return res.status(400).send({
                message: "Choose renter or landlord"
            })
        }

        const existingUser = await UserModel.findOne({ email: email })
        if (existingUser) {
            return res.status(400).send({
                message: "Account already exists"
            })
        }

        const saltround = await bcryptjs.genSalt(10)
        const hashedPassword = await bcryptjs.hash(password, saltround)

        // Code for the "confirm your email" link, valid for 24 hours
        const emailCode = createLinkCode()

        const user = await UserModel.create({
            firstname: firstname.trim(),
            lastname: lastname.trim(),
            email,
            password: hashedPassword,
            role,
            emailToken: hashCode(emailCode),
            emailTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });

        await sendVerifyEmail(user, emailCode)

        const token = createToken(user)

        res.status(201).send({
            message: "Account registered successfully. Check your email to confirm it.",
            data: {
                user: userData(user),
                token
            }
        })
    } catch (error) {
        console.log(error);
        if (error.code == 11000) {
            return res.status(400).send({
                message: "Account already exists"
            })
        }
        res.status(400).send({
            message: "Account creation failed"
        })
    }
}

const verifyEmail = async (req, res) => {
    const { token } = req.body
    try {
        if (!token) {
            return res.status(400).send({
                message: "This link is missing its code"
            })
        }

        const user = await UserModel.findOne({
            emailToken: hashCode(token),
            emailTokenExpires: { $gt: new Date() }
        })
        if (!user) {
            return res.status(400).send({
                message: "This link is invalid or has expired. Request a new one."
            })
        }

        user.emailVerified = true
        user.emailToken = undefined
        user.emailTokenExpires = undefined
        await user.save()

        res.status(200).send({
            message: "Email confirmed",
            data: userData(user)
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not confirm email"
        })
    }
}

const resendVerification = async (req, res) => {
    try {
        const user = req.user
        if (user.emailVerified) {
            return res.status(200).send({
                message: "Your email is already confirmed"
            })
        }

        const emailCode = createLinkCode()
        user.emailToken = hashCode(emailCode)
        user.emailTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000)
        await user.save()

        await sendVerifyEmail(user, emailCode)

        res.status(200).send({
            message: "We sent you a new confirmation link"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not send the email, try again"
        })
    }
}

const loginUser = async (req, res) => {
    const { password } = req.body
    const email = (req.body.email || "").trim().toLowerCase()
    try {
        if (!email || !password) {
            return res.status(400).send({
                message: "Email and password are required"
            })
        }

        const isUser = await UserModel.findOne({ email: email }).select("+password")
        if (!isUser) {
            return res.status(400).send({
                message: "Invalid credentials"
            })
        }
        const isMatch = await bcryptjs.compare(password, isUser.password)
        if (!isMatch) {
            return res.status(400).send({
                message: "Invalid credentials"
            })
        }
        if (isUser.suspended) {
            return res.status(403).send({
                message: "This account has been suspended"
            })
        }

        const token = createToken(isUser)

        res.status(200).send({
            message: "Login successful",
            data: {
                user: userData(isUser),
                token
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Login failed"
        })
    }
}

// Returns the logged-in user (used when the React app reloads)
const getMe = async (req, res) => {
    res.status(200).send({
        message: "User fetched",
        data: userData(req.user)
    })
}

const forgotPassword = async (req, res) => {
    const email = (req.body.email || "").trim().toLowerCase()
    try {
        if (!email) {
            return res.status(400).send({
                message: "Email is required"
            })
        }

        const user = await UserModel.findOne({ email: email })
        if (user && !user.suspended) {
            const resetCode = createLinkCode()
            user.resetToken = hashCode(resetCode)
            user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour
            await user.save()
            await sendResetEmail(user, resetCode)
        }

        // Same answer whether the email exists or not, so nobody can check who has an account
        res.status(200).send({
            message: "If that email has an account, we sent a reset link to it."
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Something went wrong, try again"
        })
    }
}

const resetPassword = async (req, res) => {
    const { token, password } = req.body
    try {
        if (!token || !password) {
            return res.status(400).send({
                message: "Password is required"
            })
        }
        if (!isStrongPassword(password)) {
            return res.status(400).send({
                message: PASSWORD_MESSAGE
            })
        }

        const user = await UserModel.findOne({
            resetToken: hashCode(token),
            resetTokenExpires: { $gt: new Date() }
        })
        if (!user) {
            return res.status(400).send({
                message: "This link is invalid or has expired. Request a new one."
            })
        }

        const saltround = await bcryptjs.genSalt(10)
        user.password = await bcryptjs.hash(password, saltround)
        user.resetToken = undefined
        user.resetTokenExpires = undefined
        user.emailVerified = true // they opened a link sent to their inbox
        await user.save()

        res.status(200).send({
            message: "Password changed",
            data: {
                user: userData(user),
                token: createToken(user)
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not reset password"
        })
    }
}

// First-time setup: phone number and optional profile photo
const completeOnboarding = async (req, res) => {
    const { firstname, lastname, phone, photo } = req.body
    try {
        const user = req.user

        if (user.role == "landlord" && !phone) {
            return res.status(400).send({
                message: "Landlords need a phone number"
            })
        }
        // Nigerian number like 08012345678 or +2348012345678
        if (phone && !/^(\+234|0)[789][01]\d{8}$/.test(phone)) {
            return res.status(400).send({
                message: "Enter a valid Nigerian phone number, e.g. 08012345678"
            })
        }

        if ((firstname && !isValidName(firstname)) || (lastname && !isValidName(lastname))) {
            return res.status(400).send({
                message: "Names can only have letters, at least 2 characters"
            })
        }

        if (firstname) user.firstname = firstname.trim()
        if (lastname) user.lastname = lastname.trim()
        if (phone) user.phone = phone

        // Photo is optional (sent as a base64 string, like on the register page)
        if (photo) {
            const image = await cloudinary.uploader.upload(photo, {
                resource_type: "image",
                folder: "ile-alayo/avatars"
            })
            user.photo = {
                public_id: image.public_id,
                secure_url: image.secure_url
            }
        }

        user.onboardingComplete = true
        await user.save()

        res.status(200).send({
            message: "Profile saved",
            data: userData(user)
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not save your profile"
        })
    }
}

// PROFILE PAGE

// Update name, phone and photo. Email can't be changed here.
// photo: a new photo as a base64 string (optional)
// removePhoto: true to delete the current photo
const updateProfile = async (req, res) => {
    const { firstname, lastname, phone, photo, removePhoto } = req.body
    try {
        const user = req.user

        if (!firstname || !lastname || !isValidName(firstname) || !isValidName(lastname)) {
            return res.status(400).send({
                message: "Names can only have letters, at least 2 characters"
            })
        }
        if (user.role == "landlord" && !phone) {
            return res.status(400).send({
                message: "Landlords need a phone number"
            })
        }
        // Nigerian number like 08012345678 or +2348012345678
        if (phone && !/^(\+234|0)[789][01]\d{8}$/.test(phone)) {
            return res.status(400).send({
                message: "Enter a valid Nigerian phone number, e.g. 08012345678"
            })
        }

        user.firstname = firstname.trim()
        user.lastname = lastname.trim()
        user.phone = phone || ""

        // old photo id on Cloudinary, deleted after a change
        let oldPhotoId = ""
        if (user.photo && user.photo.public_id) {
            oldPhotoId = user.photo.public_id
        }

        if (photo) {
            // New photo: upload it
            const image = await cloudinary.uploader.upload(photo, {
                resource_type: "image",
                folder: "ile-alayo/avatars"
            })
            user.photo = {
                public_id: image.public_id,
                secure_url: image.secure_url
            }
        } else if (removePhoto) {
            // No photo any more
            user.photo = undefined
        }

        await user.save()

        // Delete the old photo from Cloudinary if it was replaced or removed.
        // if this fails just log it - the profile is already saved
        if (oldPhotoId && (photo || removePhoto)) {
            try {
                await cloudinary.uploader.destroy(oldPhotoId)
            } catch (error) {
                console.log(error);
            }
        }

        res.status(200).send({
            message: "Profile updated",
            data: userData(user)
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not update your profile"
        })
    }
}

// Change password while logged in: needs the current password first
const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body
    try {
        if (!currentPassword || !newPassword) {
            return res.status(400).send({
                message: "Enter your current and new password"
            })
        }
        if (!isStrongPassword(newPassword)) {
            return res.status(400).send({
                message: PASSWORD_MESSAGE
            })
        }

        // req.user doesn't include the password, so load it
        const user = await UserModel.findById(req.user._id).select("+password")

        const isMatch = await bcryptjs.compare(currentPassword, user.password)
        if (!isMatch) {
            return res.status(400).send({
                message: "Your current password is not correct"
            })
        }

        const isSame = await bcryptjs.compare(newPassword, user.password)
        if (isSame) {
            return res.status(400).send({
                message: "Choose a password you haven't used here before"
            })
        }

        const saltround = await bcryptjs.genSalt(10)
        user.password = await bcryptjs.hash(newPassword, saltround)
        await user.save()

        res.status(200).send({
            message: "Password changed"
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not change your password"
        })
    }
}

module.exports = {
    registerUser,
    verifyEmail,
    resendVerification,
    loginUser,
    getMe,
    forgotPassword,
    resetPassword,
    completeOnboarding,
    updateProfile,
    changePassword,
    userData
}
