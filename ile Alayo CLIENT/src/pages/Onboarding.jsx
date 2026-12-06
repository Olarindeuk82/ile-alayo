import { useFormik } from 'formik'
import axios from 'axios'
import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { onboardingSchema } from '../utils/validation'
import { homePageFor } from '../utils/constants'

// First-time setup right after sign-up
const Onboarding = () => {
    const cookies = new Cookies()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const user = useSelector(state => state.user)
    const isLandlord = user.role == "landlord"

    const formik = useFormik({
        initialValues: {
            firstname: user.firstname || "",
            lastname: user.lastname || "",
            phone: user.phone || "",
            photo: ""
        },
        onSubmit: async (values) => {
            let body = {
                firstname: values.firstname,
                lastname: values.lastname,
                phone: values.phone,
                photo: values.photo
            }
            try {
                const token = cookies.get("token")
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/onboarding`, body, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                const updatedUser = response.data.data
                dispatch(setUser(updatedUser))

                // Landlords go straight to verification, everyone else to their home page
                if (isLandlord) {
                    navigate("/landlord/verification")
                } else {
                    navigate(homePageFor(updatedUser))
                }
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Could not save, try again")
            }
        },
        validationSchema: onboardingSchema(isLandlord)
    })

    // Turn the chosen image into a base64 string Cloudinary can accept
    const handlePhoto = (e) => {
        const file = e.target.files[0]
        if (!file) return

        if (!file.type.startsWith("image/")) {
            alert("Please choose an image file")
            e.target.value = ""
            return
        }
        if (file.size > 2 * 1024 * 1024) {
            alert("Image must be under 2MB")
            e.target.value = ""
            return
        }

        const reader = new FileReader()
        reader.onloadend = () => formik.setFieldValue("photo", reader.result)
        reader.readAsDataURL(file)
    }

    return (
        <>
            <h1 className="h4 mb-1">Let's set up your account</h1>
            <p className="text-secondary mb-4">
                {isLandlord
                    ? "A few details, then we verify you so your listings can go live."
                    : "A few details so landlords know who they're talking to."}
            </p>

            {formik.status && <div className="alert alert-danger py-2">{formik.status}</div>}

            <form onSubmit={formik.handleSubmit} noValidate>

                {/* PROFILE PHOTO (optional) */}
                <div className="d-flex align-items-center gap-3 mb-3">
                    {formik.values.photo ? (
                        <img src={formik.values.photo} alt="Preview" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
                    ) : (
                        <span className="ia-step-icon" style={{ width: 64, height: 64 }}><i className="bi bi-person"></i></span>
                    )}
                    <div>
                        <label htmlFor="photo" className="ia-label mb-1">Profile photo (optional)</label>
                        <input id="photo" type="file" accept="image/*" className="form-control form-control-sm" onChange={handlePhoto} />
                    </div>
                </div>

                {/* FIRSTNAME AND LASTNAME */}
                <div className="row g-2">
                    <div className="col-6 mb-3">
                        <label htmlFor="firstname" className="ia-label">Firstname</label>
                        <input
                            id="firstname"
                            name="firstname"
                            className={`form-control ${formik.touched.firstname && formik.errors.firstname ? "is-invalid" : ""}`}
                            value={formik.values.firstname}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                        />
                        {formik.touched.firstname && <small className="ia-error">{formik.errors.firstname}</small>}
                    </div>
                    <div className="col-6 mb-3">
                        <label htmlFor="lastname" className="ia-label">Lastname</label>
                        <input
                            id="lastname"
                            name="lastname"
                            className={`form-control ${formik.touched.lastname && formik.errors.lastname ? "is-invalid" : ""}`}
                            value={formik.values.lastname}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                        />
                        {formik.touched.lastname && <small className="ia-error">{formik.errors.lastname}</small>}
                    </div>
                </div>

                {/* PHONE */}
                <div className="mb-3">
                    <label htmlFor="phone" className="ia-label">{isLandlord ? "Phone number" : "Phone number (optional)"}</label>
                    <input
                        id="phone"
                        type="tel"
                        name="phone"
                        placeholder="08012345678"
                        className={`form-control ${formik.touched.phone && formik.errors.phone ? "is-invalid" : ""}`}
                        value={formik.values.phone}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.phone && formik.errors.phone ? (
                        <small className="ia-error">{formik.errors.phone}</small>
                    ) : (
                        <small className="text-secondary">Only shared with people you're chatting with.</small>
                    )}
                </div>

                {/* WHAT HAPPENS NEXT (landlords only) */}
                {isLandlord && (
                    <div className="alert alert-light border small">
                        <div className="fw-semibold mb-1">
                            <i className="bi bi-patch-check ia-verified me-1"></i>
                            Next: get verified
                        </div>
                        You'll upload a photo ID and proof of ownership (or authority to let). An admin reviews
                        them, usually within 1-2 working days. You can prepare listings meanwhile, but they go
                        live only after approval.
                    </div>
                )}

                <button type="submit" className="btn btn-primary w-100" disabled={formik.isSubmitting}>
                    {formik.isSubmitting ? "Saving..." : "Continue"}
                </button>
            </form>
        </>
    )
}

export default Onboarding
