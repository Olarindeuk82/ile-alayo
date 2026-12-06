import { useFormik } from 'formik'
import axios from 'axios'
import React from 'react'
import { useDispatch } from 'react-redux'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { jwtDecode } from 'jwt-decode'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { resetPasswordSchema } from '../utils/validation'
import { homePageFor } from '../utils/constants'
import PasswordInput from '../components/PasswordInput'

// Opened from the link in the email: /reset-password?token=...
const ResetPassword = () => {
    const cookies = new Cookies()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    const formik = useFormik({
        initialValues: {
            password: "",
            confirmPassword: ""
        },
        onSubmit: async (values) => {
            let body = { token: searchParams.get("token"), password: values.password }
            try {
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/reset-password`, body)
                const token = response.data.data.token
                const user = response.data.data.user

                // Log them straight in with the new password
                const tokenInfo = jwtDecode(token)
                cookies.set("token", token, { path: "/", expires: new Date(tokenInfo.exp * 1000) })
                dispatch(setUser(user))
                navigate(homePageFor(user))
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Could not reset password")
            }
        },
        validationSchema: resetPasswordSchema
    })

    return (
        <>
            <h1 className="h4 mb-1">Choose a new password</h1>
            <p className="text-secondary mb-4">Make it something you haven't used before.</p>

            {formik.status && (
                <div className="alert alert-danger py-2">
                    {formik.status} <Link to="/forgot-password">Get a new link</Link>
                </div>
            )}

            <form onSubmit={formik.handleSubmit} noValidate>

                {/* NEW PASSWORD */}
                <div className="mb-3">
                    <label htmlFor="password" className="ia-label">New password</label>
                    <PasswordInput formik={formik} name="password" placeholder="" />
                    {formik.touched.password && (
                        <small className="ia-error">{formik.errors.password}</small>
                    )}
                </div>

                {/* CONFIRM PASSWORD */}
                <div className="mb-4">
                    <label htmlFor="confirmPassword" className="ia-label">Confirm new password</label>
                    <PasswordInput formik={formik} name="confirmPassword" placeholder="" />
                    {formik.touched.confirmPassword && (
                        <small className="ia-error">{formik.errors.confirmPassword}</small>
                    )}
                </div>

                <button type="submit" className="btn btn-primary w-100" disabled={formik.isSubmitting}>
                    {formik.isSubmitting ? "Saving..." : "Save new password"}
                </button>
            </form>
        </>
    )
}

export default ResetPassword
