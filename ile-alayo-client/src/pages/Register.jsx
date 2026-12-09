import { useFormik } from 'formik'
import axios from 'axios'
import React from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { jwtDecode } from 'jwt-decode'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { registerSchema } from '../utils/validation'
import PasswordInput from '../components/PasswordInput'
import PasswordStrength from '../components/PasswordStrength'

const Register = () => {
    const cookies = new Cookies()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    // "List a home" buttons open this page with ?role=landlord
    let startingRole = "renter"
    if (searchParams.get("role") == "landlord") {
        startingRole = "landlord"
    }

    const formik = useFormik({
        initialValues: {
            firstname: "",
            lastname: "",
            email: "",
            password: "",
            role: startingRole
        },
        onSubmit: async (values) => {
            // trim() removes spaces typed before or after
            let body = {
                firstname: values.firstname.trim(),
                lastname: values.lastname.trim(),
                email: values.email.trim(),
                password: values.password,
                role: values.role
            };
            try {
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/register`, body)
                if (response.status == 201) {
                    const token = response.data.data.token
                    const user = response.data.data.user

                    const tokenInfo = jwtDecode(token)
                    cookies.set("token", token, { path: "/", expires: new Date(tokenInfo.exp * 1000) })
                    dispatch(setUser(user))

                    // Next: first-time setup
                    navigate("/onboarding")
                }
            } catch (error) {
                console.log(error);
                // Show the backend's message (like "Account already exists") if there is one
                formik.setStatus(error.response?.data?.message || "Error creating account, check your connection")
            }
        },
        validationSchema: registerSchema
    })

    return (
        <>
            <h1 className="h4 mb-1">Create your account</h1>
            <p className="text-secondary mb-4">It takes less than a minute.</p>

            {formik.status && (
                <div className="alert alert-danger py-2">{formik.status}</div>
            )}

            <form onSubmit={formik.handleSubmit} noValidate>

                {/* ROLE: renter or landlord */}
                <div className="row g-2 mb-3">
                    <div className="col-6">
                        <div
                            className={`ia-role ${formik.values.role == "renter" ? "selected" : ""}`}
                            onClick={() => formik.setFieldValue("role", "renter")}
                        >
                            <i className="bi bi-search-heart"></i>
                            <div className="fw-semibold small mt-1">I'm looking for a home</div>
                            <div className="text-secondary" style={{ fontSize: 12 }}>Search, save and message landlords.</div>
                        </div>
                    </div>
                    <div className="col-6">
                        <div
                            className={`ia-role ${formik.values.role == "landlord" ? "selected" : ""}`}
                            onClick={() => formik.setFieldValue("role", "landlord")}
                        >
                            <i className="bi bi-house-add"></i>
                            <div className="fw-semibold small mt-1">I have a home to rent</div>
                            <div className="text-secondary" style={{ fontSize: 12 }}>List apartments after we verify you.</div>
                        </div>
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
                        {formik.touched.firstname && (
                            <small className="ia-error">{formik.errors.firstname}</small>
                        )}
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
                        {formik.touched.lastname && (
                            <small className="ia-error">{formik.errors.lastname}</small>
                        )}
                    </div>
                </div>

                {/* EMAIL */}
                <div className="mb-3">
                    <label htmlFor="email" className="ia-label">Email</label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        placeholder="you@email.com"
                        className={`form-control ${formik.touched.email && formik.errors.email ? "is-invalid" : ""}`}
                        value={formik.values.email}
                        onChange={(e) => { formik.setStatus(undefined); formik.handleChange(e) }}
                        onBlur={formik.handleBlur}
                    />
                    {formik.touched.email && (
                        <small className="ia-error">{formik.errors.email}</small>
                    )}
                </div>

                {/* PASSWORD */}
                <div className="mb-4">
                    <label htmlFor="password" className="ia-label">Password</label>
                    <PasswordInput formik={formik} name="password" placeholder="" />
                    {formik.touched.password && formik.errors.password && (
                        <small className="ia-error">{formik.errors.password}</small>
                    )}
                    <PasswordStrength password={formik.values.password} />
                </div>

                {/* SUBMIT BUTTON */}
                <button type="submit" className="btn btn-primary w-100" disabled={formik.isSubmitting}>
                    {formik.isSubmitting ? "Creating account..." : "Create account"}
                </button>
                <p className="small text-secondary text-center mt-2 mb-0">
                    By creating an account, you agree to our{" "}
                    <Link to="/terms" target="_blank">Terms of use</Link> and{" "}
                    <Link to="/privacy" target="_blank">Privacy policy</Link>.
                </p>

            </form>

            <p className="text-center small mt-4 mb-0">
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </>
    );
}

export default Register
