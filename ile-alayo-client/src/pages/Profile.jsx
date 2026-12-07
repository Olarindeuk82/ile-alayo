import React, { useState } from 'react'
import axios from 'axios'
import { useFormik } from 'formik'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { profileSchema, changePasswordSchema } from '../utils/validation'
import { shrinkImage } from '../utils/files'
import { smallPhoto, PHOTO_SIZE } from '../utils/images'
import PasswordInput from '../components/PasswordInput'

const cookies = new Cookies()

// My profile: change name, phone and photo, and change password.
// Email can't be changed here (it's the login and is already confirmed).
const Profile = () => {
    const dispatch = useDispatch()
    const user = useSelector(state => state.user)
    const isLandlord = user.role == "landlord"

    const [photoPreview, setphotoPreview] = useState("")   // new photo picked, not saved yet
    const [removePhoto, setremovePhoto] = useState(false)  // true after "Remove photo"
    const [savedMessage, setsavedMessage] = useState("")
    const [passwordMessage, setpasswordMessage] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    // Which photo to show: the new one, nothing (removed), or the saved one
    let photoToShow = ""
    if (photoPreview) {
        photoToShow = photoPreview
    } else if (!removePhoto && user.photo && user.photo.secure_url) {
        photoToShow = smallPhoto(user.photo.secure_url, PHOTO_SIZE.avatar * 2)
    }

    let roleLabel = "Renter"
    if (isLandlord) roleLabel = "Landlord"
    if (user.role == "admin") roleLabel = "Administrator"

    // ---------- FORM 1: PROFILE DETAILS ----------
    const profileForm = useFormik({
        initialValues: {
            firstname: user.firstname || "",
            lastname: user.lastname || "",
            phone: user.phone || ""
        },
        onSubmit: async (values) => {
            setsavedMessage("")
            let body = {
                firstname: values.firstname,
                lastname: values.lastname,
                phone: values.phone,
                photo: photoPreview,
                removePhoto: removePhoto
            }
            try {
                let response = await axios.put(`${import.meta.env.VITE_BASE_URL}/profile`, body, authHeader)
                dispatch(setUser(response.data.data))   // navbar name and photo update straight away
                setphotoPreview("")
                setremovePhoto(false)
                setsavedMessage("Your profile has been updated.")
            } catch (error) {
                console.log(error);
                profileForm.setStatus(error.response?.data?.message || "Could not save, try again")
            }
        },
        validationSchema: profileSchema(isLandlord)
    })

    // A new photo was chosen: check it, shrink it, show a preview
    const handlePhoto = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        if (!file.type.startsWith("image/")) {
            profileForm.setStatus("Please choose an image file")
            e.target.value = ""
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            profileForm.setStatus("Image must be under 10MB")
            e.target.value = ""
            return
        }

        try {
            const smallerImage = await shrinkImage(file)
            setphotoPreview(smallerImage)
            setremovePhoto(false)
            profileForm.setStatus(undefined)
            setsavedMessage("")
        } catch (error) {
            console.log(error);
            profileForm.setStatus("Could not read this image")
        }
        e.target.value = ""
    }

    const handleRemovePhoto = () => {
        setphotoPreview("")
        setremovePhoto(true)
        setsavedMessage("")
    }

    // ---------- FORM 2: CHANGE PASSWORD ----------
    const passwordForm = useFormik({
        initialValues: {
            currentPassword: "",
            newPassword: "",
            confirmPassword: ""
        },
        onSubmit: async (values, { resetForm }) => {
            setpasswordMessage("")
            let body = {
                currentPassword: values.currentPassword,
                newPassword: values.newPassword
            }
            try {
                await axios.put(`${import.meta.env.VITE_BASE_URL}/change-password`, body, authHeader)
                resetForm()
                setpasswordMessage("Your password has been changed.")
            } catch (error) {
                console.log(error);
                passwordForm.setStatus(error.response?.data?.message || "Could not change password, try again")
            }
        },
        validationSchema: changePasswordSchema
    })

    return (
        <div className="container py-4 ia-profile">
            <Link to="/" className="ia-back-link">
                <i className="bi bi-arrow-left me-1"></i>Back to home
            </Link>
            <h1 className="h3 mb-1">My profile</h1>
            <p className="text-secondary mb-4">Update your details and password.</p>

            <div className="row g-4">

                {/* ===== LEFT: PROFILE DETAILS ===== */}
                <div className="col-lg-7">
                    <form className="ia-side-card" onSubmit={profileForm.handleSubmit} noValidate>
                        <h2 className="h5 mb-3">Profile details</h2>

                        {profileForm.status && <div className="alert alert-danger py-2">{profileForm.status}</div>}
                        {savedMessage && <div className="alert alert-success py-2">{savedMessage}</div>}

                        {/* PHOTO */}
                        <div className="d-flex align-items-center gap-3 mb-4">
                            {photoToShow ? (
                                <img src={photoToShow} alt="Your profile photo" className="ia-profile-photo" />
                            ) : (
                                <span className="ia-profile-photo ia-profile-initials">
                                    {(user.firstname[0] + user.lastname[0]).toUpperCase()}
                                </span>
                            )}
                            <div className="d-flex flex-wrap gap-2">
                                <label htmlFor="photo" className="btn btn-outline-primary btn-sm mb-0">
                                    <i className="bi bi-camera me-1"></i>{photoToShow ? "Change photo" : "Add photo"}
                                </label>
                                <input id="photo" type="file" accept="image/*" className="d-none" onChange={handlePhoto} />
                                {photoToShow && (
                                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleRemovePhoto}>
                                        Remove photo
                                    </button>
                                )}
                            </div>
                        </div>
                        {(photoPreview || removePhoto) && (
                            <p className="small text-secondary mt-n2 mb-3">Click "Save changes" to keep this photo change.</p>
                        )}

                        {/* FIRSTNAME AND LASTNAME */}
                        <div className="row g-2">
                            <div className="col-sm-6 mb-3">
                                <label htmlFor="firstname" className="ia-label">Firstname</label>
                                <input
                                    id="firstname"
                                    name="firstname"
                                    className={`form-control ${profileForm.touched.firstname && profileForm.errors.firstname ? "is-invalid" : ""}`}
                                    value={profileForm.values.firstname}
                                    onChange={profileForm.handleChange}
                                    onBlur={profileForm.handleBlur}
                                />
                                {profileForm.touched.firstname && <small className="ia-error">{profileForm.errors.firstname}</small>}
                            </div>
                            <div className="col-sm-6 mb-3">
                                <label htmlFor="lastname" className="ia-label">Lastname</label>
                                <input
                                    id="lastname"
                                    name="lastname"
                                    className={`form-control ${profileForm.touched.lastname && profileForm.errors.lastname ? "is-invalid" : ""}`}
                                    value={profileForm.values.lastname}
                                    onChange={profileForm.handleChange}
                                    onBlur={profileForm.handleBlur}
                                />
                                {profileForm.touched.lastname && <small className="ia-error">{profileForm.errors.lastname}</small>}
                            </div>
                        </div>

                        {/* EMAIL (can't be changed) */}
                        <div className="mb-3">
                            <label htmlFor="email" className="ia-label">Email</label>
                            <input id="email" className="form-control" value={user.email} disabled />
                            <small className="text-secondary">
                                {user.emailVerified ? (
                                    <><i className="bi bi-check-circle-fill ia-verified me-1"></i>Confirmed. Your email can't be changed.</>
                                ) : (
                                    "Not confirmed yet. Check your inbox for the link."
                                )}
                            </small>
                        </div>

                        {/* PHONE */}
                        <div className="mb-4">
                            <label htmlFor="phone" className="ia-label">{isLandlord ? "Phone number" : "Phone number (optional)"}</label>
                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                placeholder="08012345678"
                                className={`form-control ${profileForm.touched.phone && profileForm.errors.phone ? "is-invalid" : ""}`}
                                value={profileForm.values.phone}
                                onChange={profileForm.handleChange}
                                onBlur={profileForm.handleBlur}
                            />
                            {profileForm.touched.phone && profileForm.errors.phone ? (
                                <small className="ia-error">{profileForm.errors.phone}</small>
                            ) : (
                                <small className="text-secondary">Only shared with people you're chatting with.</small>
                            )}
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={profileForm.isSubmitting}>
                            {profileForm.isSubmitting ? "Saving..." : "Save changes"}
                        </button>
                    </form>
                </div>

                {/* ===== RIGHT: ACCOUNT + PASSWORD ===== */}
                <div className="col-lg-5 d-flex flex-column gap-4">

                    {/* ACCOUNT SUMMARY */}
                    <div className="ia-side-card">
                        <h2 className="h5 mb-3">Account</h2>
                        <div className="d-flex justify-content-between py-1">
                            <span className="text-secondary">Account type</span>
                            <span className="fw-semibold">{roleLabel}</span>
                        </div>

                        {/* Landlords: where their verification stands */}
                        {isLandlord && (
                            <div className="d-flex justify-content-between align-items-center py-1">
                                <span className="text-secondary">Verification</span>
                                {user.landlordStatus == "approved" && <span className="fw-semibold ia-verified"><i className="bi bi-patch-check-fill me-1"></i>Verified</span>}
                                {user.landlordStatus == "pending" && <span className="fw-semibold">Waiting for review</span>}
                                {(user.landlordStatus == "none" || user.landlordStatus == "rejected") && (
                                    <Link to="/landlord/verification" className="fw-semibold">Get verified</Link>
                                )}
                            </div>
                        )}
                    </div>

                    {/* CHANGE PASSWORD */}
                    <form className="ia-side-card" onSubmit={passwordForm.handleSubmit} noValidate>
                        <h2 className="h5 mb-3">Change password</h2>

                        {passwordForm.status && <div className="alert alert-danger py-2">{passwordForm.status}</div>}
                        {passwordMessage && <div className="alert alert-success py-2">{passwordMessage}</div>}

                        <div className="mb-3">
                            <label htmlFor="currentPassword" className="ia-label">Current password</label>
                            <PasswordInput formik={passwordForm} name="currentPassword" />
                            {passwordForm.touched.currentPassword && <small className="ia-error">{passwordForm.errors.currentPassword}</small>}
                        </div>
                        <div className="mb-3">
                            <label htmlFor="newPassword" className="ia-label">New password</label>
                            <PasswordInput formik={passwordForm} name="newPassword" />
                            {passwordForm.touched.newPassword && passwordForm.errors.newPassword ? (
                                <small className="ia-error">{passwordForm.errors.newPassword}</small>
                            ) : (
                                <small className="text-secondary">At least 8 characters with a letter and a number.</small>
                            )}
                        </div>
                        <div className="mb-4">
                            <label htmlFor="confirmPassword" className="ia-label">Confirm new password</label>
                            <PasswordInput formik={passwordForm} name="confirmPassword" />
                            {passwordForm.touched.confirmPassword && <small className="ia-error">{passwordForm.errors.confirmPassword}</small>}
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={passwordForm.isSubmitting}>
                            {passwordForm.isSubmitting ? "Changing..." : "Change password"}
                        </button>
                        <div className="small text-secondary mt-3">
                            Forgot your current password? Log out, then use "Forgot password" on the log in page.
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default Profile
