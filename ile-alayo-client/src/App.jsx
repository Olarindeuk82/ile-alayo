import React, { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import axios from 'axios'
import Cookies from 'universal-cookie'
import { setUser, logoutUser } from './redux/appSlice'

import { MainLayout, AuthLayout } from './components/Layouts'
import Authguard from './auth/Authguard'
import GuestOnly from './auth/GuestOnly'

import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Onboarding from './pages/Onboarding'
import LandlordDashboard from './pages/LandlordDashboard'
import LandlordVerification from './pages/LandlordVerification'
import AdminDashboard from './pages/AdminDashboard'
import MyListings from './pages/MyListings'
import ListingForm from './pages/ListingForm'
import FindHome from './pages/FindHome'
import ListingDetails from './pages/ListingDetails'
import SavedHomes from './pages/SavedHomes'
import Messages from './pages/Messages'
import ComingSoon from './pages/ComingSoon'
import NotFound from './pages/NotFound'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import Profile from './pages/Profile'

const cookies = new Cookies()

const App = () => {
  const dispatch = useDispatch()

  // When the app opens, get the latest user details from the API
  // (e.g. their email got confirmed or an admin approved them while they were away)
  useEffect(() => {
    const refreshUser = async () => {
      const token = cookies.get("token")
      if (!token) {
        dispatch(logoutUser())
        return
      }
      try {
        let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        dispatch(setUser(response.data.data))
      } catch (error) {
        console.log(error);
        // Token expired or account suspended: log them out
        if (error.response?.status == 401 || error.response?.status == 403) {
          cookies.remove("token", { path: "/" })
          dispatch(logoutUser())
        }
      }
    }
    refreshUser()
  }, [])

  return (
    <Routes>

      {/* GREEN PAGES WITH THE WHITE LOGO */}
      <Route element={<AuthLayout />}>
        {/* guest only */}
        <Route element={<GuestOnly />}>
          <Route path='/login' element={<Login />} />
          <Route path='/register' element={<Register />} />
          <Route path='/forgot-password' element={<ForgotPassword />} />
          <Route path='/reset-password' element={<ResetPassword />} />
        </Route>
        <Route path='/verify-email' element={<VerifyEmail />} />
        <Route element={<Authguard skipOnboardingCheck={true} />}>
          <Route path='/onboarding' element={<Onboarding />} />
        </Route>
      </Route>

      {/* NORMAL PAGES: WHITE NAVBAR WITH THE BLACK LOGO */}
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path='/listings' element={<FindHome />} />
        <Route path='/listings/:id' element={<ListingDetails />} />
        <Route path='/terms' element={<Terms />} />
        <Route path='/privacy' element={<Privacy />} />

        {/* everyone who is logged in */}
        <Route element={<Authguard />}>
          <Route path='/profile' element={<Profile />} />
        </Route>

        {/* renters only */}
        <Route element={<Authguard allowedRoles={["renter"]} />}>
          <Route path='/favourites' element={<SavedHomes />} />
        </Route>

        {/* renters and landlords */}
        <Route element={<Authguard allowedRoles={["renter", "landlord"]} />}>
          <Route path='/messages' element={<Messages />} />
          <Route path='/messages/:id' element={<Messages />} />
        </Route>

        {/* landlords only */}
        <Route element={<Authguard allowedRoles={["landlord"]} />}>
          <Route path='/landlord' element={<LandlordDashboard />} />
          <Route path='/landlord/listings' element={<MyListings />} />
          <Route path='/landlord/listings/new' element={<ListingForm />} />
          <Route path='/landlord/listings/:id/edit' element={<ListingForm />} />
          <Route path='/landlord/verification' element={<LandlordVerification />} />
        </Route>

        {/* admin only */}
        <Route element={<Authguard allowedRoles={["admin"]} />}>
          <Route path='/admin' element={<AdminDashboard />} />
        </Route>

        {/* wild card routing */}
        <Route path='*' element={<NotFound />} />
      </Route>

    </Routes>
  )
}

export default App
