import { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

// Shared by every page that shows a heart (Find a home, listing details, Saved homes).
// isSaved(id)    -> true if this renter saved the home
// toggleSave(id) -> saves or un-saves it. Sends guests to log in first.
export const useFavourites = () => {
    const user = useSelector(state => state.user)
    const navigate = useNavigate()
    const location = useLocation()
    const [savedIds, setsavedIds] = useState([])

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    // Load the saved ids once for renters
    useEffect(() => {
        if (!user || user.role != "renter") {
            setsavedIds([])
            return
        }
        const loadIds = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/favourites/ids`, authHeader)
                setsavedIds(response.data.data)
            } catch (error) {
                console.log(error);
            }
        }
        loadIds()
    }, [user ? user.id : ""])

    const isSaved = (listingId) => {
        return savedIds.includes(String(listingId))
    }

    // Returns a message to show when it can't save, otherwise ""
    const toggleSave = async (listingId) => {
        if (!user) {
            // Log in, then come straight back to this page
            navigate("/login", { state: { from: location.pathname + location.search } })
            return ""
        }
        if (user.role != "renter") {
            return "Only renter accounts can save homes."
        }

        const id = String(listingId)
        try {
            if (isSaved(id)) {
                // Remove it straight away on screen, then tell the API
                let newIds = []
                for (let i = 0; i < savedIds.length; i++) {
                    if (savedIds[i] != id) newIds.push(savedIds[i])
                }
                setsavedIds(newIds)
                await axios.delete(`${import.meta.env.VITE_BASE_URL}/favourites/${id}`, authHeader)
            } else {
                setsavedIds(savedIds.concat([id]))
                await axios.post(`${import.meta.env.VITE_BASE_URL}/favourites/${id}`, {}, authHeader)
            }
            return ""
        } catch (error) {
            console.log(error);
            // Undo on screen if the API said no
            setsavedIds(savedIds)
            return error.response?.data?.message || "Could not update saved homes"
        }
    }

    return { isSaved, toggleSave }
}
