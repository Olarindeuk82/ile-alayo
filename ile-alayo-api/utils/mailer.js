const nodemailer = require("nodemailer")

let transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.APP_MAIL,
        pass: process.env.MAIL_PASS,
    },
    // Give up if Gmail doesn't answer in time, instead of waiting for minutes
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
});

const APP_NAME = process.env.APP_NAME || "Ilé Aláyọ̀";
const APP_URL = process.env.CLIENT_URL || "#";
const GREEN = "#1F6F50";

// The logo in emails is loaded from Cloudinary, because email apps like Gmail
// can't load pictures from localhost. Run "npm run upload-logo" once to put it there.
// If Cloudinary isn't set up, we fall back to the logo on the React app.
let LOGO_URL = `${APP_URL}/brand/ile-alayo-logo-h96.png`
if (process.env.CLOUD_API_NAME) {
    LOGO_URL = `https://res.cloudinary.com/${process.env.CLOUD_API_NAME}/image/upload/ile-alayo/brand/email-logo.png`
}

// Escape user input before putting it inside HTML
const escapeHtml = (str = "") =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// The same frame is used for every email: logo on top, message, green button, footer
const emailLayout = (heading, message, buttonText, buttonLink) => {
    return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#F7F8F7;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F8F7;">
        <tr>
            <td align="center" style="padding:40px 16px;">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background-color:#ffffff;border-radius:12px;">

                    <!-- Logo -->
                    <tr>
                        <td style="padding:28px 40px;border-bottom:3px solid ${GREEN};">
                            <img src="${LOGO_URL}" alt="${APP_NAME}" height="48" style="display:block;border:0;">
                        </td>
                    </tr>

                    <!-- Message -->
                    <tr>
                        <td style="padding:36px 40px 8px;">
                            <h1 style="margin:0 0 16px;font-family:Helvetica,Arial,sans-serif;font-size:24px;color:#111111;">${heading}</h1>
                            <div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:26px;color:#2B2B2B;">${message}</div>
                        </td>
                    </tr>

                    <!-- Button -->
                    <tr>
                        <td style="padding:16px 40px 40px;">
                            <a href="${buttonLink}" target="_blank" style="display:inline-block;padding:14px 28px;background-color:${GREEN};border-radius:8px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${buttonText}</a>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:24px 40px;background-color:#fafafa;border-radius:0 0 12px 12px;">
                            <p style="margin:0;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#6B6B6B;">&copy; ${new Date().getFullYear()} ${APP_NAME}. Find your home with joy.</p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

// Send an email. We wait for it to finish because on Vercel the function
// can be paused as soon as the response is sent, which would cut the email off.
// If sending fails we only log it, so the user's request still succeeds.
const sendMail = async (to, subject, html) => {
    let mailOptions = {
        from: `"${APP_NAME}" <${process.env.APP_MAIL}>`,
        to: to,
        subject: subject,
        html: html
    };

    try {
        const info = await transporter.sendMail(mailOptions)
        console.log('Email sent: ' + info.response);
    } catch (error) {
        console.log(error);
    }
}

const sendVerifyEmail = async (user, token) => {
    const link = `${APP_URL}/verify-email?token=${token}`
    const html = emailLayout(
        `Welcome, ${escapeHtml(user.firstname)}`,
        `<p>Please confirm your email to start using ${APP_NAME}. This link expires in 24 hours.</p>`,
        "Confirm email",
        link
    )
    await sendMail(user.email, `Confirm your email for ${APP_NAME}`, html)
}

const sendResetEmail = async (user, token) => {
    const link = `${APP_URL}/reset-password?token=${token}`
    const html = emailLayout(
        "Reset your password",
        `<p>Someone asked to reset your password. If it was you, use the button below within 1 hour. If not, you can ignore this email.</p>`,
        "Reset password",
        link
    )
    await sendMail(user.email, "Reset your password", html)
}

const sendLandlordDecisionEmail = async (user, approved, reason) => {
    let html
    if (approved) {
        html = emailLayout(
            "You're verified",
            `<p>Your documents were approved. Your listings can now go live with a verified badge.</p>`,
            "Go to dashboard",
            `${APP_URL}/landlord`
        )
    } else {
        html = emailLayout(
            "Verification not approved",
            `<p>Reason: ${escapeHtml(reason || "Not specified")}</p><p>You can upload new documents from your dashboard.</p>`,
            "Update documents",
            `${APP_URL}/landlord/verification`
        )
    }
    await sendMail(user.email, approved ? "You're verified on Ilé Aláyọ̀" : "Your verification needs attention", html)
}

const sendNewMessageEmail = async (user, senderName, listingTitle, conversationId) => {
    const html = emailLayout(
        "You have a new message",
        `<p><strong>${escapeHtml(senderName)}</strong> sent you a message about <em>${escapeHtml(listingTitle)}</em>.</p>`,
        "Open chat",
        `${APP_URL}/messages/${conversationId}`
    )
    await sendMail(user.email, `New message from ${senderName}`, html)
}

const sendExpiryReminderEmail = async (user, listing) => {
    const html = emailLayout(
        "Is your apartment still available?",
        `<p><em>${escapeHtml(listing.title)}</em> will be hidden from renters in 2 days unless you confirm it's still available.</p>`,
        "Confirm listing",
        `${APP_URL}/landlord/listings`
    )
    await sendMail(user.email, "Your listing expires in 2 days", html)
}

const sendListingHiddenEmail = async (user, listing, reason) => {
    const html = emailLayout(
        "Your listing has been hidden",
        `<p>Our team has hidden <em>${escapeHtml(listing.title)}</em> from renters.</p>
         <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
         <p>If you think this is a mistake, reply to this email and we'll take another look.</p>`,
        "View my listings",
        `${APP_URL}/landlord/listings`
    )
    await sendMail(user.email, "Your listing has been hidden", html)
}

const sendAccountSuspendedEmail = async (user, reason) => {
    const html = emailLayout(
        "Your account has been suspended",
        `<p>Your ${escapeHtml(APP_NAME)} account has been suspended, so you can't log in for now.</p>
         <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
         <p>If you think this is a mistake, reply to this email.</p>`,
        "Visit Ilé Aláyọ̀",
        `${APP_URL}`
    )
    await sendMail(user.email, "Your account has been suspended", html)
}

module.exports = {
    sendVerifyEmail,
    sendResetEmail,
    sendLandlordDecisionEmail,
    sendNewMessageEmail,
    sendExpiryReminderEmail,
    sendListingHiddenEmail,
    sendAccountSuspendedEmail
}
