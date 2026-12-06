// Uploads the black logo to Cloudinary so it shows inside emails.
// Run once:  npm run upload-logo
// (Run it again only if the logo ever changes.)
require("dotenv").config()
const path = require("path")
const cloudinary = require("cloudinary").v2

cloudinary.config({
    api_key: process.env.CLOUD_API_KEY,
    cloud_name: process.env.CLOUD_API_NAME,
    api_secret: process.env.CLOUD_API_SECRET
})

const uploadLogo = async () => {
    // The logo lives in the React project: ile Alayo CLIENT/public/brand
    const logoPath = path.join(__dirname, "..", "..", "ile Alayo CLIENT", "public", "brand", "ile-alayo-logo-h96.png")

    try {
        const result = await cloudinary.uploader.upload(logoPath, {
            public_id: "ile-alayo/brand/email-logo", // fixed name, so the email link never changes
            overwrite: true,
            invalidate: true
        })
        console.log("Logo uploaded. Emails will now use:")
        console.log(result.secure_url)
    } catch (error) {
        console.log("Upload failed:", error.message || error)
        console.log("Check CLOUD_API_NAME, CLOUD_API_KEY and CLOUD_API_SECRET in your .env")
    }
}

uploadLogo()
