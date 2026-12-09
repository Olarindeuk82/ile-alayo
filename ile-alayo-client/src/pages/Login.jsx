import { useFormik } from 'formik'
import axios from 'axios'
import React from 'react'
import { useDispatch } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { jwtDecode } from 'jwt-decode'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { loginSchema } from '../utils/validation'
import { homePageFor } from '../utils/constants'
import PasswordInput from '../components/PasswordInput'

const Login = () => {
    const cookies = new Cookies()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()

    const formik = useFormik({
        initialValues: {
            email: "",
            password: ""
        },
        onSubmit: async (values) => {
            // trim() removes spaces typed before or after the email
            let body = { email: values.email.trim(), password: values.password };
            try {
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/login`, body)
                if (response.status == 200) {
                    const token = response.data.data.token
                    const user = response.data.data.user

                    // Save the token in a cookie that expires when the token expires
                    const tokenInfo = jwtDecode(token)
                    cookies.set("token", token, { path: "/", expires: new Date(tokenInfo.exp * 1000) })
                    dispatch(setUser(user))

                    // Go back to the page they wanted, or to their home page
                    const wantedPage = location.state?.from
                    if (wantedPage && user.onboardingComplete) {
                        navigate(wantedPage)
                    } else {
                        navigate(homePageFor(user))
                    }
                }
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Error logging in, check your connection")
            }
        },
        validationSchema: loginSchema
    })

    return (
        <>
            <h1 className="h4 mb-1">Welcome back</h1>
            <p className="text-secondary mb-4">Log in to your Ilé Aláyọ̀ account.</p>

            {formik.status && (
                <div className="alert alert-danger py-2">{formik.status}</div>
            )}

            <form onSubmit={formik.handleSubmit} noValidate>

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
                    {/* Show the error only after the user has clicked into this box */}
                    {formik.touched.email && (
                        <small className="ia-error">{formik.errors.email}</small>
                    )}
                </div>

                {/* PASSWORD */}
                <div className="mb-2">
                    <label htmlFor="password" className="ia-label">Password</label>
                    <PasswordInput formik={formik} name="password" placeholder="Password" />
                    {formik.touched.password && (
                        <small className="ia-error">{formik.errors.password}</small>
                    )}
                </div>

                <div className="text-end mb-3">
                    <Link to="/forgot-password" className="small">Forgot password?</Link>
                </div>

                {/* SUBMIT BUTTON */}
                <button type="submit" className="btn btn-primary w-100" disabled={formik.isSubmitting}>
                    {formik.isSubmitting ? "Logging in..." : "Log in"}
                </button>

            </form>

            <p className="text-center small mt-4 mb-0">
                New here? <Link to="/register">Create an account</Link>
            </p>
        </>
    );
}

export default Login
