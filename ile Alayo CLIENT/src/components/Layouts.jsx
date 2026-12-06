import { Link, Outlet, useLocation } from "react-router-dom"
import Navbar from "./Navbar"
import Footer from "./Footer"
import EmailBanner from "./EmailBanner"

// Normal pages: white navbar with the black logo
export const MainLayout = () => {
  const location = useLocation()
  const path = location.pathname

  // The footer only shows on the public browsing pages:
  // Home, Find a home, a home's details page, Saved homes, Terms and Privacy.
  // Work screens (Messages, Admin, landlord pages) don't need it.
  let showFooter = false
  if (path == "/") showFooter = true
  if (path == "/listings") showFooter = true
  if (path.startsWith("/listings/")) showFooter = true   // e.g. /listings/6750ab...
  if (path == "/favourites") showFooter = true
  if (path == "/terms") showFooter = true
  if (path == "/privacy") showFooter = true

  return (
    <>
      <Navbar />
      <EmailBanner />
      <main>
        <Outlet />
      </main>
      {showFooter && <Footer />}
    </>
  )
}

// Login, register, etc: green background with the white logo
export const AuthLayout = () => {
  const location = useLocation()

  // Each screen has its own photo behind a green layer
  let pageClass = "ia-auth"

  // LOG IN: keys being handed over
  if (location.pathname == "/login") {
    pageClass = "ia-auth ia-login-photo"
  }

  // SIGN UP: a happy new tenant in his new home
  if (location.pathname == "/register") {
    pageClass = "ia-auth ia-signup-photo"
  }

  // ONBOARDING (first-time setup): photo of a happy family with their keys
  if (location.pathname == "/onboarding") {
    pageClass = "ia-auth ia-onboarding-photo"
  }

  return (
    <main className={pageClass}>
      {/* BACK TO HOME: for people who don't want to log in or sign up right now */}
      <Link to="/" className="ia-back-home">
        <i className="bi bi-arrow-left me-2"></i>Back to home
      </Link>

      <div className="container">
        <Link to="/" aria-label="Ilé Aláyọ̀ home">
          <img src="/brand/ile-alayo-logo-white-h144.png" alt="Ilé Aláyọ̀" className="ia-auth-logo" />
        </Link>
        <div className="ia-auth-card shadow-sm">
          <Outlet />
        </div>
      </div>
    </main>
  )
}
