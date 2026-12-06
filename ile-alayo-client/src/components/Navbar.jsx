import { useEffect, useState } from "react"
import axios from "axios"
import { useDispatch, useSelector } from "react-redux"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"
import Cookies from "universal-cookie"
import { logoutUser } from "../redux/appSlice"
import { getPusher, stopPusher } from "../utils/pusherClient"

const cookies = new Cookies()

const Navbar = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [open, setopen] = useState(false)
  const user = useSelector(state => state.user)
  const location = useLocation()
  const [unread, setunread] = useState(0)   // number on the Messages link

  const close = () => setopen(false)

  const canChat = user && (user.role == "renter" || user.role == "landlord")

  // How many unread messages. Checked on every page change, and live when a message arrives.
  useEffect(() => {
    if (!canChat) {
      setunread(0)
      return
    }

    const loadUnread = async () => {
      try {
        let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/conversations/unread-count`, {
          headers: { Authorization: `Bearer ${cookies.get("token")}` }
        })
        setunread(response.data.data.unread)
      } catch (error) {
        console.log(error);
      }
    }
    loadUnread()

    const pusher = getPusher()
    let channel = null
    if (pusher) {
      channel = pusher.subscribe(`private-user-${user.id}`)
      channel.bind("inbox-update", loadUnread)
    }
    return () => {
      if (channel) channel.unbind("inbox-update", loadUnread)
    }
  }, [user ? user.id : "", location.pathname])

  const logout = () => {
    cookies.remove("token", { path: "/" })
    stopPusher() // close the live chat connection
    dispatch(logoutUser())
    close()
    navigate("/login")
  }

  return (
    <nav className="navbar navbar-expand-md ia-navbar sticky-top py-2">
      <div className="container">

        {/* LOGO */}
        <Link to="/" className="navbar-brand py-0" onClick={close} aria-label="Ilé Aláyọ̀ home">
          <img src="/brand/ile-alayo-logo-h96.png" alt="Ilé Aláyọ̀" className="ia-logo" />
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          className="navbar-toggler border-0"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setopen(!open)}
        >
          <i className={`bi ${open ? "bi-x-lg" : "bi-list"} fs-3`}></i>
        </button>

        <div className={`collapse navbar-collapse ${open ? "show" : ""}`}>
          <ul className="navbar-nav ms-auto align-items-md-center gap-md-2">

            {/* LINKS FOR EVERYONE / RENTERS */}
            {(!user || user.role == "renter") && (
              <li className="nav-item"><NavLink to="/listings" className="nav-link" onClick={close}>Find a home</NavLink></li>
            )}
            {user && user.role == "renter" && (
              <li className="nav-item"><NavLink to="/favourites" className="nav-link" onClick={close}>Saved</NavLink></li>
            )}

            {/* LINKS FOR LANDLORDS */}
            {user && user.role == "landlord" && (
              <>
                <li className="nav-item"><NavLink to="/landlord" end className="nav-link" onClick={close}>Dashboard</NavLink></li>
                <li className="nav-item"><NavLink to="/landlord/listings" className="nav-link" onClick={close}>My listings</NavLink></li>
              </>
            )}

            {/* MESSAGES (renters and landlords) */}
            {user && user.role != "admin" && (
              <li className="nav-item">
                <NavLink to="/messages" className="nav-link" onClick={close}>
                  Messages
                  {unread > 0 && <span className="badge rounded-pill ia-badge-live ms-1">{unread > 99 ? "99+" : unread}</span>}
                </NavLink>
              </li>
            )}

            {/* LINKS FOR ADMIN */}
            {user && user.role == "admin" && (
              <li className="nav-item"><NavLink to="/admin" className="nav-link" onClick={close}>Admin</NavLink></li>
            )}

            {/* LOGGED OUT: log in + list a home. LOGGED IN: name + log out */}
            {user ? (
              <>
                <li className="nav-item d-flex align-items-center gap-2 ms-md-2 my-2 my-md-0">
                  <span className="ia-step-icon" style={{ width: 34, height: 34, fontSize: 14 }}>
                    {(user.firstname[0] + user.lastname[0]).toUpperCase()}
                  </span>
                  <span className="fw-semibold">{user.firstname}</span>
                </li>
                <li className="nav-item">
                  <button className="btn btn-outline-secondary btn-sm ms-md-2" onClick={logout}>Log out</button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item"><NavLink to="/login" className="nav-link" onClick={close}>Log in</NavLink></li>
                <li className="nav-item">
                  <Link to="/register?role=landlord" className="btn btn-primary ms-md-2 my-2 my-md-0" onClick={close}>List a home</Link>
                </li>
              </>
            )}

          </ul>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
