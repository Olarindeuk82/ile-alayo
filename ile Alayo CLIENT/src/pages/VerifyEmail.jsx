import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { setUser } from '../redux/appSlice'
import { homePageFor } from '../utils/constants'

// Opened from the link in the email: /verify-email?token=...
const VerifyEmail = () => {
    const [searchParams] = useSearchParams()
    const dispatch = useDispatch()
    const user = useSelector(state => state.user)
    const [status, setstatus] = useState("working") // working, done or error
    const [message, setmessage] = useState("")
    const alreadyRan = useRef(false)

    useEffect(() => {
        // StrictMode runs effects twice in development; only confirm once
        if (alreadyRan.current) return
        alreadyRan.current = true

        const confirmEmail = async () => {
            const token = searchParams.get("token")
            if (!token) {
                setstatus("error")
                setmessage("This link is missing its code.")
                return
            }
            try {
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/verify-email`, { token })
                // If the person who clicked is logged in as this same account, update them
                if (user && user.id == response.data.data.id) {
                    dispatch(setUser(response.data.data))
                }
                setstatus("done")
            } catch (error) {
                console.log(error);
                setstatus("error")
                setmessage(error.response?.data?.message || "Could not confirm your email")
            }
        }
        confirmEmail()
    }, [])

    return (
        <div className="text-center">
            {status == "working" && <p className="mb-0">Confirming your email...</p>}

            {status == "done" && (
                <>
                    <i className="bi bi-check-circle-fill text-primary" style={{ fontSize: 48 }}></i>
                    <h1 className="h4 mt-2">Email confirmed</h1>
                    <p className="text-secondary">You're all set.</p>
                    <Link to={user ? homePageFor(user) : "/login"} className="btn btn-primary w-100">Continue</Link>
                </>
            )}

            {status == "error" && (
                <>
                    <i className="bi bi-exclamation-circle text-danger" style={{ fontSize: 48 }}></i>
                    <h1 className="h4 mt-2">We couldn't confirm your email</h1>
                    <p className="text-secondary">{message}</p>
                    <Link to={user ? homePageFor(user) : "/login"} className="btn btn-outline-primary w-100">
                        {user ? "Back to the app" : "Log in to get a new link"}
                    </Link>
                </>
            )}
        </div>
    )
}

export default VerifyEmail
