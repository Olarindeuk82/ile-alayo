const jwt = require("jsonwebtoken")
const UserModel = require("../models/user.model")

// Checks the token sent as "Authorization: Bearer <token>" and loads the user
const verifyAuth = async (req, res, next) => {
    const header = req.headers["authorization"]

    if (!header) {
        return res.status(401).send({
            message: "Please log in"
        })
    }

    // "Bearer abc123" -> "abc123"
    const token = header.split(" ")[1]

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await UserModel.findById(decoded.id)
        if (!user) {
            return res.status(401).send({
                message: "User not found, please log in again"
            })
        }
        if (user.suspended) {
            return res.status(403).send({
                message: "This account has been suspended"
            })
        }

        req.user = user;
        next();
    } catch (error) {
        console.log(error);
        res.status(401).send({
            message: "Your session has expired, please log in again"
        })
    }
};

// Only lets the listed roles through, like checkRole("landlord") or checkRole("landlord", "admin")
const checkRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).send({
                message: "You don't have access to this"
            })
        }
        next();
    }
}

// Renters and landlords must confirm their email before chatting or listing
const checkEmailVerified = (req, res, next) => {
    if (!req.user.emailVerified) {
        return res.status(403).send({
            message: "Please confirm your email first"
        })
    }
    next();
}

// Landlords can only publish after an admin has approved their documents
const checkApprovedLandlord = (req, res, next) => {
    if (req.user.role == "admin") {
        return next();
    }
    if (req.user.role != "landlord" || req.user.landlordStatus != "approved") {
        return res.status(403).send({
            message: "Your landlord account must be verified before you can publish"
        })
    }
    next();
}

module.exports = { verifyAuth, checkRole, checkEmailVerified, checkApprovedLandlord }
