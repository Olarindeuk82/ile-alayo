import { useState } from "react"
import { useSelector } from "react-redux"
import axios from "axios"
import Cookies from "universal-cookie"

const cookies = new Cookies()

// Yellow bar shown to logged-in users who haven't confirmed their email yet
const EmailBanner = () => {
  const user = useSelector(state => state.user)
  const [note, setnote] = useState("")
  const [sending, setsending] = useState(false)

  if (!user || user.emailVerified) {
    return null
  }

  const resend = async () => {
    setsending(true)
    try {
      const token = cookies.get("token")
      let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/resend-verification`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setnote(response.data.message)
    } catch (error) {
      console.log(error);
      setnote(error.response?.data?.message || "Could not send the email, try again")
    }
    setsending(false)
  }

  return (
    <div className="alert alert-warning rounded-0 mb-0 py-2 small text-center">
      <i className="bi bi-envelope-exclamation me-1"></i>
      Confirm your email ({user.email}) to message landlords and post listings.{" "}
      {note ? (
        <span className="fw-semibold">{note}</span>
      ) : (
        <button className="btn btn-link btn-sm p-0 align-baseline" onClick={resend} disabled={sending}>
          {sending ? "Sending..." : "Resend link"}
        </button>
      )}
    </div>
  )
}

export default EmailBanner
