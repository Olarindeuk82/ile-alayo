import * as yup from "yup"

// At least 8 characters, with a small letter, a capital letter, a number and a symbol (same rule as the API)
export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/
export const PASSWORD_MESSAGE = "Password needs 8+ characters, a capital letter, a small letter, a number and a symbol"

// Names: letters only (accents like Ọlá are fine), spaces, hyphens and apostrophes like O'Neil
export const NAME_RULE = /^[\p{L}\p{M}' -]+$/u

// Nigerian phone number like 08012345678 or +2348012345678
export const PHONE_RULE = /^(\+234|0)[789][01]\d{8}$/

export const registerSchema = yup.object({
    firstname: yup.string().trim().min(2, "Minimum of two characters").matches(NAME_RULE, "Letters only, no numbers or symbols").required("Firstname is required"),
    lastname: yup.string().trim().min(2, "Minimum of two characters").matches(NAME_RULE, "Letters only, no numbers or symbols").required("Lastname is required"),
    email: yup.string().trim().email("Invalid email address").required("Email is required"),
    password: yup.string().required("Password is required").matches(PASSWORD_RULE, PASSWORD_MESSAGE),
    role: yup.string().oneOf(["renter", "landlord"], "Choose renter or landlord").required("Choose renter or landlord")
})

export const loginSchema = yup.object({
    email: yup.string().trim().email("Invalid email address").required("Email is required"),
    password: yup.string().required("Password is required")
})

export const forgotPasswordSchema = yup.object({
    email: yup.string().trim().email("Invalid email address").required("Email is required")
})

export const resetPasswordSchema = yup.object({
    password: yup.string().required("Password is required").matches(PASSWORD_RULE, PASSWORD_MESSAGE),
    confirmPassword: yup.string().oneOf([yup.ref("password")], "Passwords do not match").required("Confirm your password")
})

export const onboardingSchema = (isLandlord) => yup.object({
    firstname: yup.string().trim().min(2, "Minimum of two characters").matches(NAME_RULE, "Letters only, no numbers or symbols").required("Firstname is required"),
    lastname: yup.string().trim().min(2, "Minimum of two characters").matches(NAME_RULE, "Letters only, no numbers or symbols").required("Lastname is required"),
    phone: isLandlord
        ? yup.string().matches(PHONE_RULE, "Enter a Nigerian number, e.g. 08012345678").required("Phone number is required")
        : yup.string().matches(PHONE_RULE, { message: "Enter a Nigerian number, e.g. 08012345678", excludeEmptyString: true })
})

// Money boxes: empty is fine (counts as 0), otherwise a whole number of Naira
const feeRule = yup.number().typeError("Numbers only").min(0, "Can't be negative").nullable()

export const listingSchema = yup.object({
    title: yup.string().min(10, "At least 10 characters, e.g. 2 bedroom flat in Lekki Phase 1").required("Title is required"),
    type: yup.string().required("Choose a property type"),
    bedrooms: yup.number().typeError("Numbers only").min(0).max(20).required("Required"),
    bathrooms: yup.number().typeError("Numbers only").min(0).max(20).required("Required"),
    rentPeriod: yup.string().oneOf(["year", "month", "week", "night"], "Choose how often rent is paid").required("Choose how often rent is paid"),
    // Yearly rent must be at least ₦10,000; monthly, weekly and nightly at least ₦1,000
    rent: yup.number().typeError("Numbers only").required("Rent is required")
        .when("rentPeriod", {
            is: "year",
            then: (rule) => rule.min(10000, "Enter the yearly rent in Naira"),
            otherwise: (rule) => rule.min(1000, "Enter at least ₦1,000")
        }),
    // Only asked for when rent isn't yearly, like "minimum 2 weeks"
    minStay: yup.number().typeError("Numbers only")
        .when("rentPeriod", {
            is: "year",
            then: (rule) => rule.notRequired(),
            otherwise: (rule) => rule.min(1, "At least 1").max(365, "Too long").required("Enter the minimum stay")
        }),
    caution: feeRule,
    agreement: feeRule,
    agency: feeRule,
    inspection: feeRule,
    state: yup.string().required("Choose a state"),
    city: yup.string().required("City or LGA is required"),
    area: yup.string().required("Area is required"),
    address: yup.string().min(5, "Enter the full address").required("Address is required"),
    description: yup.string().min(30, "Describe the place in at least 30 characters").required("Description is required"),
    latitude: yup.number().typeError("Drop a pin on the map").required("Drop a pin on the map"),
    longitude: yup.number().typeError("Drop a pin on the map").required("Drop a pin on the map")
})

// Profile page: same rules as onboarding (landlords must keep a phone number)
export const profileSchema = (isLandlord) => onboardingSchema(isLandlord)

// Profile page: change password while logged in
export const changePasswordSchema = yup.object({
    currentPassword: yup.string().required("Enter your current password"),
    newPassword: yup.string().required("Enter a new password").matches(PASSWORD_RULE, PASSWORD_MESSAGE),
    confirmPassword: yup.string().oneOf([yup.ref("newPassword")], "Passwords do not match").required("Confirm your new password")
})
