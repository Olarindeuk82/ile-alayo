import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link } from 'react-router-dom'
import Cookies from 'universal-cookie'
import ListingCard from '../components/ListingCard'
import { useFavourites } from '../utils/useFavourites'

const cookies = new Cookies()

const SavedHomes = () => {
    const [homes, sethomes] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const { isSaved, toggleSave } = useFavourites()

    useEffect(() => {
        const loadSaved = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/favourites`, {
                    headers: { Authorization: `Bearer ${cookies.get("token")}` }
                })
                sethomes(response.data.data)
            } catch (error) {
                console.log(error);
                seterror(error.response?.data?.message || "Could not load your saved homes")
            }
            setloading(false)
        }
        loadSaved()
    }, [])

    // Un-saving here also removes the card from the page
    const removeHome = async (id) => {
        const problem = await toggleSave(id)
        if (problem) {
            seterror(problem)
            return
        }
        let newHomes = []
        for (let i = 0; i < homes.length; i++) {
            if (homes[i]._id != id) newHomes.push(homes[i])
        }
        sethomes(newHomes)
    }

    // Live homes first, then the ones that are no longer available
    let available = []
    let unavailable = []
    for (let i = 0; i < homes.length; i++) {
        if (homes[i].available) {
            available.push(homes[i])
        } else {
            unavailable.push(homes[i])
        }
    }

    return (
        <div className="container py-4">
            <h1 className="h3 mb-1">Saved homes</h1>
            <p className="text-secondary mb-4">Tap the heart on any home to save it here.</p>

            {error && <div className="alert alert-danger py-2">{error}</div>}

            {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

            {!loading && homes.length == 0 && (
                <div className="border rounded-3 p-5 text-center">
                    <span className="ia-step-icon mb-3"><i className="bi bi-heart"></i></span>
                    <h2 className="h5">No saved homes yet</h2>
                    <p className="text-secondary">Save homes you like so you can compare them later.</p>
                    <Link to="/listings" className="btn btn-primary">Find a home</Link>
                </div>
            )}

            {!loading && available.length > 0 && (
                <div className="row g-3">
                    {available.map((home) => (
                        <div key={home._id} className="col-sm-6 col-lg-4 col-xl-3">
                            <ListingCard listing={home} saved={isSaved(home._id)} onToggleSave={removeHome} />
                        </div>
                    ))}
                </div>
            )}

            {/* Homes that were rented out or taken down since they were saved */}
            {!loading && unavailable.length > 0 && (
                <>
                    <h2 className="h6 text-secondary mt-5 mb-3">No longer available</h2>
                    {unavailable.map((home) => (
                        <div key={home._id} className="ia-listing-row mb-2 opacity-75">
                            <div className="ia-listing-thumb">
                                {home.images.length > 0 ? <img src={smallPhoto(home.images[0].secure_url, PHOTO_SIZE.thumb)} alt="" /> : <i className="bi bi-image text-secondary"></i>}
                            </div>
                            <div className="flex-grow-1">
                                <div className="fw-semibold">{home.title}</div>
                                <div className="small text-secondary">{home.area}, {home.state} · {home.rented ? "Rented out" : "Taken down by the landlord"}</div>
                            </div>
                            <button className="btn btn-sm btn-outline-secondary" onClick={() => removeHome(home._id)}>Remove</button>
                        </div>
                    ))}
                </>
            )}
        </div>
    )
}

export default SavedHomes
