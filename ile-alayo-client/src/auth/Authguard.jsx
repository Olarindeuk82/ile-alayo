import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

// Only logged-in users get through.
// allowedRoles: like ["landlord"]. Leave it empty to allow any role.
// skipOnboardingCheck: true only for the onboarding page itself.
const Authguard = ({ redirectPath = "/login", allowedRoles = [], skipOnboardingCheck = false, children }) => {
  const token = cookies.get("token")
  const user = useSelector(state => state.user)
  const location = useLocation()

  // Not logged in
  if (!token || !user) {
    return <Navigate to={redirectPath} replace state={{ from: location.pathname }} />
  }

  // Logged in but hasn't finished the first-time setup
  if (!skipOnboardingCheck && !user.onboardingComplete) {
    return <Navigate to="/onboarding" replace />
  }

  // Logged in but this page is for a different role
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children ? children : <Outlet />
}

export default Authguard
