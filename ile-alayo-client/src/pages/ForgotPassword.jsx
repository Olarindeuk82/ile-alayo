import { useFormik } from 'formik'
import axios from 'axios'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { forgotPasswordSchema } from '../utils/validation'

const ForgotPassword = () => {
    const [sentMessage, setsentMessage] = useState("")

    const formik = useFormik({
        initialValues: {
            email: ""
        },
        onSubmit: async (values) => {
            try {
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/forgot-password`, { email: values.email.trim() })
                setsentMessage(response.data.message)
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Something went wrong, try again")
            }
        },
        validationSchema: forgotPasswordSchema
    })

    return (
        <>
            <h1 className="h4 mb-1">Reset your password</h1>
            <p className="text-secondary mb-4">Enter your email and we'll send you a reset link.</p>

            {sentMessage ? (
                <div className="alert alert-success">{sentMessage}</div>
            ) : (
                <form onSubmit={formik.handleSubmit} noValidate>
                    {formik.status && <div className="alert alert-danger py-2">{formik.status}</div>}

                    {/* EMAIL */}
                    <div className="mb-3">
                        <label htmlFor="email" className="ia-label">Email</label>
                        <input
                            id="email"
                            type="email"
                            name="email"
                            className={`form-control ${formik.touched.email && formik.errors.email ? "is-invalid" : ""}`}
                            value={formik.values.email}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                        />
                        {formik.touched.email && (
                            <small className="ia-error">{formik.errors.email}</small>
                        )}
                    </div>

                    <button type="submit" className="btn btn-primary w-100" disabled={formik.isSubmitting}>
                        {formik.isSubmitting ? "Sending..." : "Send reset link"}
                    </button>
                </form>
            )}

            <p className="text-center small mt-4 mb-0">
                <Link to="/login">Back to log in</Link>
            </p>
        </>
    )
}

export default ForgotPassword
