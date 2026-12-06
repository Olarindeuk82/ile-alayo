import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import { homePageFor } from '../utils/constants'

const cookies = new Cookies()

// Login and register pages: if you're already logged in, go to your home page instead
const GuestOnly = () => {
  const token = cookies.get("token")
  const user = useSelector(state => state.user)

  if (token && user) {
    return <Navigate to={homePageFor(user)} replace />
  }
  return <Outlet />
}

export default GuestOnly
