// Keep these the same as the API's listing.model.js
export const PROPERTY_TYPES = [
    { value: "single-room", label: "Single room" },
    { value: "self-contain", label: "Self-contain" },
    { value: "mini-flat", label: "Mini flat" },
    { value: "flat", label: "Flat" },
    { value: "duplex", label: "Duplex" },
    { value: "bungalow", label: "Bungalow" },
    { value: "terrace", label: "Terrace" },
    { value: "serviced-apartment", label: "Serviced apartment" }
]

// Where people can contact Ilé Aláyọ̀ about privacy, terms or their account.
// Change this to a support address (e.g. support@yourdomain.com) when you have one.
export const CONTACT_EMAIL = "olarinde.uk@gmail.com"

// The date the Terms and Privacy pages were last changed. Update it whenever you edit them.
export const LEGAL_UPDATED = "6 December 2026"

// How often rent is paid (must match the API's utils/rentPeriods.js)
export const RENT_PERIODS = [
    { value: "year", label: "Per year" },
    { value: "month", label: "Per month" },
    { value: "week", label: "Per week" },
    { value: "night", label: "Per night" }
]

// "week" -> "/week" (shown after a price). Old listings have no period, so they are yearly.
export const perPeriod = (period) => {
    return "/" + (period || "year")
}

// Short version for small map price tags: yearly shows nothing extra, e.g. "₦450k",
// others show "₦50k/wk", "₦150k/mo", "₦15k/night"
export const shortPeriod = (period) => {
    if (period == "month") return "/mo"
    if (period == "week") return "/wk"
    if (period == "night") return "/night"
    return ""
}

// (2, "week") -> "2 weeks", (1, "night") -> "1 night"
export const periodCount = (count, period) => {
    const number = Number(count || 1)
    const word = period || "year"
    if (number == 1) return "1 " + word
    return number + " " + word + "s"
}

export const NIGERIAN_STATES = [
    "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
    "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo",
    "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa",
    "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba",
    "Yobe", "Zamfara"
]

// 1500000 -> "₦1,500,000"
export const formatNaira = (amount) => {
    return "₦" + Number(amount || 0).toLocaleString("en-NG")
}

// Where each kind of user goes after logging in
export const homePageFor = (user) => {
    if (!user) return "/"
    if (!user.onboardingComplete) return "/onboarding"
    if (user.role == "admin") return "/admin"
    if (user.role == "landlord") return "/landlord"
    return "/listings"
}

// 1500000 -> "₦1.5m", 750000 -> "₦750k" (short prices for map pins)
export const shortNaira = (amount) => {
    const number = Number(amount || 0)
    if (number >= 1000000) {
        const millions = Math.round(number / 100000) / 10 // one decimal place
        return "₦" + millions + "m"
    }
    if (number >= 1000) {
        return "₦" + Math.round(number / 1000) + "k"
    }
    return "₦" + number
}

// "mini-flat" -> "Mini flat"
export const typeLabel = (value) => {
    for (let i = 0; i < PROPERTY_TYPES.length; i++) {
        if (PROPERTY_TYPES[i].value == value) return PROPERTY_TYPES[i].label
    }
    return value
}

// A date -> "today", "3 days ago", "2 months ago"
export const timeAgo = (date) => {
    if (!date) return ""
    const days = Math.floor((Date.now() - new Date(date).getTime()) / (24 * 60 * 60 * 1000))
    if (days <= 0) return "today"
    if (days == 1) return "yesterday"
    if (days < 30) return days + " days ago"
    const months = Math.floor(days / 30)
    if (months == 1) return "1 month ago"
    return months + " months ago"
}

// Reasons a renter can report a listing (must match the API)
export const REPORT_REASONS = [
    { value: "fake-listing", label: "Looks fake or a scam" },
    { value: "asked-for-payment-before-viewing", label: "Asked me to pay before viewing" },
    { value: "already-rented", label: "Already rented" },
    { value: "wrong-price-or-fees", label: "Wrong price or hidden fees" },
    { value: "wrong-location", label: "Wrong location" },
    { value: "other", label: "Something else" }
]

export const reportReasonLabel = (value) => {
    for (let i = 0; i < REPORT_REASONS.length; i++) {
        if (REPORT_REASONS[i].value == value) return REPORT_REASONS[i].label
    }
    return value
}
