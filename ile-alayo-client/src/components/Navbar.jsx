import { useEffect, useRef, useState } from "react"
import axios from "axios"
import { useDispatch, useSelector } from "react-redux"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"
import Cookies from "universal-cookie"
import { logoutUser } from "../redux/appSlice"
import { getPusher, stopPusher } from "../utils/pusherClient"
import { getStartingTheme, applyTheme } from "../utils/theme"
import { smallPhoto, PHOTO_SIZE } from "../utils/images"

const cookies = new Cookies()

// The home types shown straight on the navbar (for visitors and renters).
// "value" must match PROPERTY_TYPES in utils/constants.js
const MAIN_TYPES = [
  { value: "self-contain", label: "Self-contain" },
  { value: "mini-flat", label: "Mini flat" },
  { value: "flat", label: "Flats" },
  { value: "duplex", label: "Duplex" },
  { value: "serviced-apartment", label: "Shortlet" }
]

// The other home types, inside the "More" menu
const MORE_TYPES = [
  { value: "single-room", label: "Single room" },
  { value: "bungalow", label: "Bungalow" },
  { value: "terrace", label: "Terrace" },
  { value: "serviced-apartment", label: "Serviced apartment" }
]

const Navbar = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector(state => state.user)
  const navRef = useRef(null)

  const [open, setopen] = useState(false)              // phone menu open or closed
  const [openMenu, setopenMenu] = useState("")         // "", "more" or "account" (desktop dropdowns)
  const [unread, setunread] = useState(0)              // number on the Messages icon
  const [savedCount, setsavedCount] = useState(0)      // number on the Saved heart
  const [theme, settheme] = useState(getStartingTheme())

  const canChat = user && (user.role == "renter" || user.role == "landlord")
  const isRenter = user && user.role == "renter"
  const isLandlord = user && user.role == "landlord"
  const isAdmin = user && user.role == "admin"
  const showTypes = !user || isRenter   // visitors and renters browse by home type

  // Close every menu
  const close = () => {
    setopen(false)
    setopenMenu("")
  }

  // Open one desktop dropdown, or close it if it's already open
  const toggleMenu = (name) => {
    if (openMenu == name) {
      setopenMenu("")
    } else {
      setopenMenu(name)
    }
  }

  // ---------- LIGHT / DARK MODE ----------
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const switchTheme = () => {
    if (theme == "dark") {
      settheme("light")
    } else {
      settheme("dark")
    }
  }

  // ---------- CLOSE MENUS WHEN THE PAGE CHANGES OR YOU CLICK OUTSIDE ----------
  useEffect(() => {
    close()
  }, [location.pathname, location.search])

  useEffect(() => {
    const clickOutside = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setopenMenu("")
      }
    }
    document.addEventListener("mousedown", clickOutside)
    return () => document.removeEventListener("mousedown", clickOutside)
  }, [])

  // ---------- UNREAD MESSAGES ----------
  // Checked on every page change, and live when a message arrives.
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

  // ---------- SAVED HOMES COUNT (renters) ----------
  // Checked on every page change, so it updates after you tap a heart and move on.
  useEffect(() => {
    if (!isRenter) {
      setsavedCount(0)
      return
    }
    const loadSaved = async () => {
      try {
        let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/favourites/ids`, {
          headers: { Authorization: `Bearer ${cookies.get("token")}` }
        })
        setsavedCount(response.data.data.length)
      } catch (error) {
        console.log(error);
      }
    }
    loadSaved()
  }, [user ? user.id : "", location.pathname])

  const logout = () => {
    cookies.remove("token", { path: "/" })
    stopPusher() // close the live chat connection
    dispatch(logoutUser())
    close()
    navigate("/login")
  }

  // Is this home type the one being shown on Find a home right now?
  const isTypeActive = (value) => {
    if (location.pathname != "/listings") return false
    const params = new URLSearchParams(location.search)
    return params.get("type") == value
  }

  // Is one of the "More" types active? (so "More" gets underlined)
  let moreActive = false
  for (let i = 0; i < MORE_TYPES.length; i++) {
    if (MORE_TYPES[i].value != "serviced-apartment" && isTypeActive(MORE_TYPES[i].value)) {
      moreActive = true
    }
  }

  // Short numbers for the badges: 120 -> "99+"
  const badgeText = (count) => {
    if (count > 99) return "99+"
    return count
  }

  // Name and role under the avatar
  let roleLabel = "Renter account"
  if (isLandlord) roleLabel = "Landlord account"
  if (isAdmin) roleLabel = "Administrator"

  // Links inside the account menu (desktop dropdown and phone menu)
  let accountLinks = []
  if (isRenter) {
    accountLinks = [
      { to: "/favourites", label: "Saved homes", count: savedCount },
      { to: "/messages", label: "Messages", count: unread }
    ]
  }
  if (isLandlord) {
    accountLinks = [
      { to: "/landlord", label: "Dashboard", count: 0 },
      { to: "/landlord/listings", label: "My listings", count: 0 },
      { to: "/landlord/verification", label: "Get verified", count: 0 },
      { to: "/messages", label: "Messages", count: unread }
    ]
  }
  if (isAdmin) {
    accountLinks = [
      { to: "/admin", label: "Admin panel", count: 0 }
    ]
  }

  // Everyone signed in gets "My profile" at the top
  if (user) {
    accountLinks = [{ to: "/profile", label: "My profile", count: 0 }].concat(accountLinks)
  }

  // The round avatar: profile photo if there is one, otherwise initials
  let avatar = null
  if (user) {
    if (user.photo && user.photo.secure_url) {
      avatar = <img src={smallPhoto(user.photo.secure_url, PHOTO_SIZE.avatar)} alt="" className="ia-avatar-circle" />
    } else {
      avatar = <span className="ia-avatar-circle">{(user.firstname[0] + user.lastname[0]).toUpperCase()}</span>
    }
  }

  const logo = theme == "dark" ? "/brand/ile-alayo-logo-white-h96.png" : "/brand/ile-alayo-logo-h96.png"

  // The sun / moon button (used on desktop and on phones)
  const themeButton = (
    <button
      type="button"
      className="ia-icon-btn ia-theme-btn"
      onClick={switchTheme}
      aria-label={theme == "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme == "dark" ? "Light mode" : "Dark mode"}
    >
      <i className={`bi ${theme == "dark" ? "bi-sun" : "bi-moon"}`}></i>
    </button>
  )

  return (
    <nav className="navbar navbar-expand-xl ia-navbar sticky-top" ref={navRef}>
      <div className="container ia-nav-inner">

        {/* LOGO */}
        <Link to="/" className="navbar-brand py-0 me-xl-4" onClick={close} aria-label="Ilé Aláyọ̀ home">
          <img src={logo} alt="Ilé Aláyọ̀" className="ia-logo" />
        </Link>

        {/* PHONE / TABLET: theme button + menu button */}
        <div className="d-flex align-items-center gap-1 d-xl-none">
          {themeButton}
          <button
            className="ia-icon-btn"
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setopen(!open)}
          >
            <i className={`bi ${open ? "bi-x-lg" : "bi-list"} fs-4`}></i>
          </button>
        </div>

        <div className={`collapse navbar-collapse ${open ? "show" : ""}`}>

          {/* ---------- MAIN LINKS ---------- */}
          <ul className="navbar-nav ia-nav-links me-auto">

            {/* Phones: "Find a home" first. Desktop: the logo already takes you there. */}
            {showTypes && (
              <li className="nav-item d-xl-none">
                <NavLink to="/listings" end className="nav-link" onClick={close}>Find a home</NavLink>
              </li>
            )}

            {/* VISITORS AND RENTERS: home types */}
            {showTypes && MAIN_TYPES.map((type) => (
              <li className="nav-item" key={type.value}>
                <Link
                  to={`/listings?type=${type.value}`}
                  className={`nav-link ${isTypeActive(type.value) ? "active" : ""}`}
                  onClick={close}
                >
                  {type.label}
                </Link>
              </li>
            ))}

            {/* MORE: other home types + help links */}
            {showTypes && (
              <li className="nav-item position-relative">
                <button
                  type="button"
                  className={`nav-link ia-more-btn ${moreActive || openMenu == "more" ? "active" : ""}`}
                  aria-expanded={openMenu == "more"}
                  onClick={() => toggleMenu("more")}
                >
                  More <i className={`bi ${openMenu == "more" ? "bi-chevron-up" : "bi-chevron-down"} ms-1 small`}></i>
                </button>

                {openMenu == "more" && (
                  <div className="ia-dropdown ia-more-menu">
                    <div className="ia-dropdown-title">More home types</div>
                    <div className="ia-more-grid">
                      {MORE_TYPES.map((type) => (
                        <Link key={type.value} to={`/listings?type=${type.value}`} className="ia-dropdown-item" onClick={close}>
                          {type.label}
                        </Link>
                      ))}
                    </div>
                    <div className="ia-dropdown-line"></div>
                    <div className="ia-more-grid">
                      <Link to="/#about" className="ia-dropdown-item" onClick={close}>How it works</Link>
                      <Link to="/#faq" className="ia-dropdown-item" onClick={close}>FAQs</Link>
                    </div>
                    {!user && (
                      <Link to="/register?role=landlord" className="ia-dropdown-item ia-dropdown-highlight" onClick={close}>
                        For landlords — list your home
                      </Link>
                    )}
                  </div>
                )}
              </li>
            )}

            {/* LANDLORDS */}
            {isLandlord && (
              <>
                <li className="nav-item"><NavLink to="/listings" end className="nav-link" onClick={close}>Find a home</NavLink></li>
                <li className="nav-item"><NavLink to="/landlord" end className="nav-link" onClick={close}>Dashboard</NavLink></li>
                <li className="nav-item"><NavLink to="/landlord/listings" className="nav-link" onClick={close}>My listings</NavLink></li>
              </>
            )}

            {/* ADMIN */}
            {isAdmin && (
              <>
                <li className="nav-item"><NavLink to="/listings" end className="nav-link" onClick={close}>Find a home</NavLink></li>
                <li className="nav-item"><NavLink to="/admin" className="nav-link" onClick={close}>Admin panel</NavLink></li>
              </>
            )}
          </ul>

          {/* ---------- RIGHT SIDE (desktop) ---------- */}
          <div className="d-none d-xl-flex align-items-center gap-2">
            {themeButton}

            {/* Saved heart (renters) */}
            {isRenter && (
              <Link to="/favourites" className="ia-icon-btn position-relative" aria-label={`Saved homes, ${savedCount}`} title="Saved homes">
                <i className="bi bi-heart"></i>
                {savedCount > 0 && <span className="ia-count ia-count-green">{badgeText(savedCount)}</span>}
              </Link>
            )}

            {/* Messages (renters and landlords) */}
            {canChat && (
              <Link to="/messages" className="ia-icon-btn position-relative" aria-label={`Messages, ${unread} unread`} title="Messages">
                <i className="bi bi-chat"></i>
                {unread > 0 && <span className="ia-count ia-count-red">{badgeText(unread)}</span>}
              </Link>
            )}

            {/* Landlords: add a new home */}
            {isLandlord && (
              <Link to="/landlord/listings/new" className="btn btn-primary ia-nav-btn ms-1">
                <i className="bi bi-plus-lg me-1"></i>List a home
              </Link>
            )}

            {/* Admin badge */}
            {isAdmin && (
              <span className="ia-admin-pill"><i className="bi bi-shield-check me-1"></i>Admin</span>
            )}

            {/* LOGGED OUT: log in + list a home */}
            {!user && (
              <>
                <NavLink to="/login" className="nav-link px-3">Log in</NavLink>
                <Link to="/register?role=landlord" className="btn btn-primary ia-nav-btn">List a home</Link>
              </>
            )}

            {/* LOGGED IN: avatar with a dropdown */}
            {user && (
              <div className="position-relative ms-1">
                <button
                  type="button"
                  className="ia-avatar-btn"
                  aria-label="Account menu"
                  aria-expanded={openMenu == "account"}
                  onClick={() => toggleMenu("account")}
                >
                  {avatar}
                  <span className="fw-medium">{user.firstname}</span>
                  <i className={`bi ${openMenu == "account" ? "bi-chevron-up" : "bi-chevron-down"} small`}></i>
                </button>

                {openMenu == "account" && (
                  <div className="ia-dropdown ia-account-menu">
                    <div className="ia-account-head">
                      <div className="fw-semibold">{user.firstname} {user.lastname}</div>
                      <div className="small ia-muted">{roleLabel}</div>
                    </div>
                    {accountLinks.map((item) => (
                      <Link key={item.to} to={item.to} className="ia-dropdown-item" onClick={close}>
                        <span>{item.label}</span>
                        {item.count > 0 && <span className="ia-count-inline">{badgeText(item.count)}</span>}
                      </Link>
                    ))}
                    <div className="ia-dropdown-line"></div>
                    <button type="button" className="ia-dropdown-item ia-logout" onClick={logout}>Log out</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ---------- PHONE MENU: account part ---------- */}
          <div className="d-xl-none ia-mobile-account">

            {/* Signed in: name + account links */}
            {user && (
              <>
                <div className="d-flex align-items-center gap-3 py-2">
                  <span className="ia-avatar-big">{avatar}</span>
                  <div>
                    <div className="fw-semibold">{user.firstname} {user.lastname}</div>
                    <div className="small ia-muted">{roleLabel}</div>
                  </div>
                </div>
                {accountLinks.map((item) => (
                  <Link key={item.to} to={item.to} className="ia-dropdown-item" onClick={close}>
                    <span>{item.label}</span>
                    {item.count > 0 && <span className="ia-count-inline">{badgeText(item.count)}</span>}
                  </Link>
                ))}
              </>
            )}

            {/* Dark mode switch */}
            <div className="ia-dropdown-item">
              <span>Dark mode</span>
              <div className="form-check form-switch m-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  aria-label="Dark mode"
                  checked={theme == "dark"}
                  onChange={switchTheme}
                />
              </div>
            </div>

            {/* Logged out: buttons. Logged in: log out */}
            {!user ? (
              <div className="d-grid gap-2 mt-2">
                <Link to="/register?role=landlord" className="btn btn-primary ia-nav-btn" onClick={close}>List a home</Link>
                <Link to="/login" className="btn btn-outline-secondary ia-nav-btn" onClick={close}>Log in</Link>
              </div>
            ) : (
              <button type="button" className="ia-dropdown-item ia-logout" onClick={logout}>Log out</button>
            )}
          </div>

        </div>
      </div>
    </nav>
  )
}

export default Navbar
