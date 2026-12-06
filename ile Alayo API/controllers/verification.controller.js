const UserModel = require("../models/user.model");
const cloudinary = require("cloudinary").v2;
const { sendLandlordDecisionEmail } = require("../utils/mailer")
const { userData } = require("./user.controller")

cloudinary.config({
    api_key: process.env.CLOUD_API_KEY,
    cloud_name: process.env.CLOUD_API_NAME,
    api_secret: process.env.CLOUD_API_SECRET
})

// Vercel refuses requests bigger than 4.5MB, so each document is sent on its own
// and must be under about 4MB once turned into base64 text
const MAX_FILE_LENGTH = 4 * 1024 * 1024

// ======================================================
// LANDLORD SIDE
// ======================================================

// Shows the landlord which documents they have already uploaded
const getMyVerification = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user._id).select("+verificationDocs")

        // We only send the kind and date, never the file link itself
        let docs = []
        for (let i = 0; i < user.verificationDocs.length; i++) {
            docs.push({
                kind: user.verificationDocs[i].kind,
                format: user.verificationDocs[i].format,
                uploadedAt: user.verificationDocs[i].uploadedAt
            })
        }

        res.status(200).send({
            message: "Verification fetched",
            data: {
                landlordStatus: user.landlordStatus,
                rejectionReason: user.rejectionReason,
                docs: docs
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load your verification"
        })
    }
}

// Uploads ONE document: kind is "id" or "ownership", file is a base64 string.
// Uploading the same kind again replaces the old file.
const uploadDocument = async (req, res) => {
    const { kind, file } = req.body
    try {
        if (kind != "id" && kind != "ownership") {
            return res.status(400).send({
                message: "Choose which document this is"
            })
        }
        if (!file) {
            return res.status(400).send({
                message: "Please choose a file"
            })
        }
        // Only images and PDFs are allowed
        if (!file.startsWith("data:image/") && !file.startsWith("data:application/pdf")) {
            return res.status(400).send({
                message: "Upload a photo or a PDF"
            })
        }
        if (file.length > MAX_FILE_LENGTH) {
            return res.status(400).send({
                message: "File is too big. Use a file under 3MB."
            })
        }

        const user = await UserModel.findById(req.user._id).select("+verificationDocs")

        // Documents can't change while an admin is reviewing them, or after approval
        if (user.landlordStatus == "pending" || user.landlordStatus == "approved") {
            return res.status(400).send({
                message: "Your documents are already submitted"
            })
        }

        // type "authenticated" keeps the file PRIVATE on Cloudinary.
        // Nobody can open it without a signed link from our API.
        const uploaded = await cloudinary.uploader.upload(file, {
            resource_type: "image",
            type: "authenticated",
            folder: "ile-alayo/verification"
        })

        // If they uploaded this kind before, delete the old file and remove it from the list
        let keptDocs = []
        for (let i = 0; i < user.verificationDocs.length; i++) {
            const doc = user.verificationDocs[i]
            if (doc.kind == kind) {
                await cloudinary.uploader.destroy(doc.public_id, { resource_type: "image", type: "authenticated" })
            } else {
                keptDocs.push(doc)
            }
        }

        keptDocs.push({
            kind: kind,
            public_id: uploaded.public_id,
            format: uploaded.format,
            uploadedAt: new Date()
        })
        user.verificationDocs = keptDocs
        await user.save()

        res.status(200).send({
            message: kind == "id" ? "ID uploaded" : "Proof of ownership uploaded",
            data: {
                kind: kind,
                format: uploaded.format,
                uploadedAt: new Date()
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Upload failed, try again"
        })
    }
}

// Sends both documents to the admin for review
const submitVerification = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user._id).select("+verificationDocs")

        if (user.landlordStatus == "pending") {
            return res.status(400).send({
                message: "Your documents are already with our team"
            })
        }
        if (user.landlordStatus == "approved") {
            return res.status(400).send({
                message: "You're already verified"
            })
        }

        // Check that both documents are there
        let hasId = false
        let hasOwnership = false
        for (let i = 0; i < user.verificationDocs.length; i++) {
            if (user.verificationDocs[i].kind == "id") hasId = true
            if (user.verificationDocs[i].kind == "ownership") hasOwnership = true
        }
        if (!hasId || !hasOwnership) {
            return res.status(400).send({
                message: "Upload both your ID and proof of ownership first"
            })
        }

        user.landlordStatus = "pending"
        user.rejectionReason = undefined
        user.verificationSubmittedAt = new Date()
        await user.save()

        res.status(200).send({
            message: "Submitted. We'll email you once your documents are reviewed.",
            data: userData(user)
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not submit, try again"
        })
    }
}

// ======================================================
// ADMIN SIDE
// ======================================================

// Lists landlords by status: pending (default), approved or rejected
const getLandlords = async (req, res) => {
    let status = req.query.status || "pending"
    try {
        if (status != "pending" && status != "approved" && status != "rejected") {
            status = "pending"
        }

        const landlords = await UserModel.find({ role: "landlord", landlordStatus: status })
            .select("+verificationDocs")
            .sort({ verificationSubmittedAt: 1 }) // oldest first, so nobody waits too long

        let list = []
        for (let i = 0; i < landlords.length; i++) {
            const landlord = landlords[i]

            let docs = []
            for (let j = 0; j < landlord.verificationDocs.length; j++) {
                docs.push({
                    id: landlord.verificationDocs[j]._id,
                    kind: landlord.verificationDocs[j].kind,
                    format: landlord.verificationDocs[j].format,
                    uploadedAt: landlord.verificationDocs[j].uploadedAt
                })
            }

            list.push({
                id: landlord._id,
                firstname: landlord.firstname,
                lastname: landlord.lastname,
                email: landlord.email,
                phone: landlord.phone,
                photo: landlord.photo,
                emailVerified: landlord.emailVerified,
                landlordStatus: landlord.landlordStatus,
                rejectionReason: landlord.rejectionReason,
                submittedAt: landlord.verificationSubmittedAt,
                reviewedAt: landlord.reviewedAt,
                docs: docs
            })
        }

        res.status(200).send({
            message: "Landlords fetched",
            data: list
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load landlords"
        })
    }
}

// Creates a private link to one document. The link stops working after 10 minutes.
const getDocumentLink = async (req, res) => {
    const { userId, docId } = req.params
    try {
        const landlord = await UserModel.findById(userId).select("+verificationDocs")
        if (!landlord) {
            return res.status(404).send({
                message: "Landlord not found"
            })
        }

        let doc = null
        for (let i = 0; i < landlord.verificationDocs.length; i++) {
            if (landlord.verificationDocs[i]._id.toString() == docId) {
                doc = landlord.verificationDocs[i]
            }
        }
        if (!doc) {
            return res.status(404).send({
                message: "Document not found"
            })
        }

        const tenMinutesFromNow = Math.floor(Date.now() / 1000) + 10 * 60
        const link = cloudinary.utils.private_download_url(doc.public_id, doc.format, {
            resource_type: "image",
            type: "authenticated",
            expires_at: tenMinutesFromNow
        })

        res.status(200).send({
            message: "Link created",
            data: { url: link }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not open document"
        })
    }
}

const approveLandlord = async (req, res) => {
    const { userId } = req.params
    try {
        const landlord = await UserModel.findById(userId)
        if (!landlord || landlord.role != "landlord") {
            return res.status(404).send({
                message: "Landlord not found"
            })
        }
        if (landlord.landlordStatus != "pending") {
            return res.status(400).send({
                message: "This landlord is not waiting for review"
            })
        }

        landlord.landlordStatus = "approved"
        landlord.rejectionReason = undefined
        landlord.reviewedAt = new Date()
        await landlord.save()

        await sendLandlordDecisionEmail(landlord, true)

        res.status(200).send({
            message: `${landlord.firstname} is now verified`
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not approve, try again"
        })
    }
}

const rejectLandlord = async (req, res) => {
    const { userId } = req.params
    const { reason } = req.body
    try {
        if (!reason || reason.trim().length < 5) {
            return res.status(400).send({
                message: "Tell the landlord why, so they can fix it"
            })
        }

        const landlord = await UserModel.findById(userId)
        if (!landlord || landlord.role != "landlord") {
            return res.status(404).send({
                message: "Landlord not found"
            })
        }
        if (landlord.landlordStatus != "pending") {
            return res.status(400).send({
                message: "This landlord is not waiting for review"
            })
        }

        landlord.landlordStatus = "rejected"
        landlord.rejectionReason = reason.trim()
        landlord.reviewedAt = new Date()
        await landlord.save()

        await sendLandlordDecisionEmail(landlord, false, landlord.rejectionReason)

        res.status(200).send({
            message: `${landlord.firstname} was not approved. They've been emailed the reason.`
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not reject, try again"
        })
    }
}

module.exports = {
    getMyVerification,
    uploadDocument,
    submitVerification,
    getLandlords,
    getDocumentLink,
    approveLandlord,
    rejectLandlord
}
