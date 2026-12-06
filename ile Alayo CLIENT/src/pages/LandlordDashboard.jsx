import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

const LandlordDashboard = () => {
    const user = useSelector(state => state.user)
    const isApproved = user.landlordStatus == "approved"

    const [listings, setlistings] = useState([])
    const [loading, setloading] = useState(true)

    // Load their listings so we can show the counts
    useEffect(() => {
        const loadListings = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/listings/mine`, {
                    headers: { Authorization: `Bearer ${cookies.get("token")}` }
                })
                setlistings(response.data.data)
            } catch (error) {
                console.log(error);
            }
            setloading(false)
        }
        loadListings()
    }, [])

    // Count listings in each status
    let liveCount = 0
    let draftCount = 0
    let expiredCount = 0
    let rentedCount = 0
    let expiringSoonCount = 0
    for (let i = 0; i < listings.length; i++) {
        if (listings[i].status == "active") liveCount = liveCount + 1
        if (listings[i].status == "draft") draftCount = draftCount + 1
        if (listings[i].status == "expired") expiredCount = expiredCount + 1
        if (listings[i].status == "rented") rentedCount = rentedCount + 1
        if (listings[i].status == "active" && listings[i].daysLeft <= 4) expiringSoonCount = expiringSoonCount + 1
    }

    return (
        <div className="container py-4">
            <h1 className="h3 mb-3">Hi, {user.firstname}</h1>

            {/* VERIFICATION STATUS */}
            {user.landlordStatus == "none" && (
                <div className="alert alert-warning d-flex flex-column flex-md-row align-items-md-center gap-2">
                    <i className="bi bi-shield-exclamation fs-4"></i>
                    <div className="flex-grow-1">Get verified to publish listings. Upload your ID and proof of ownership.</div>
                    <Link to="/landlord/verification" className="btn btn-sm btn-dark">Start verification</Link>
                </div>
            )}
            {user.landlordStatus == "pending" && (
                <div className="alert alert-info d-flex flex-column flex-md-row align-items-md-center gap-2">
                    <i className="bi bi-hourglass-split fs-4"></i>
                    <div className="flex-grow-1">Your documents are with our team. We'll email you once they're reviewed.</div>
                </div>
            )}
            {user.landlordStatus == "rejected" && (
                <div className="alert alert-danger d-flex flex-column flex-md-row align-items-md-center gap-2">
                    <i className="bi bi-x-octagon fs-4"></i>
                    <div className="flex-grow-1">
                        Your verification was not approved.
                        {user.rejectionReason && <div className="small mt-1">Reason: {user.rejectionReason}</div>}
                    </div>
                    <Link to="/landlord/verification" className="btn btn-sm btn-dark">Upload new documents</Link>
                </div>
            )}
            {isApproved && (
                <div className="alert alert-success d-flex align-items-center gap-2">
                    <i className="bi bi-patch-check-fill fs-4"></i>
                    <div>You're verified. Your listings show a verified badge.</div>
                </div>
            )}

            {/* LISTINGS SUMMARY */}
            <div className="d-flex align-items-center justify-content-between mt-4 mb-3">
                <h2 className="h5 mb-0">Your listings</h2>
                {user.emailVerified ? (
                    <Link to="/landlord/listings/new" className="btn btn-primary">
                        <i className="bi bi-plus-lg me-1"></i>New listing
                    </Link>
                ) : (
                    <button className="btn btn-primary" disabled title="Confirm your email first">
                        <i className="bi bi-plus-lg me-1"></i>New listing
                    </button>
                )}
            </div>

            {expiringSoonCount > 0 && (
                <div className="alert alert-warning d-flex align-items-center gap-2">
                    <i className="bi bi-clock-history fs-5"></i>
                    <div className="flex-grow-1">{expiringSoonCount} listing(s) will be hidden soon unless you confirm they're still available.</div>
                    <Link to="/landlord/listings" className="btn btn-sm btn-dark">Review</Link>
                </div>
            )}

            {loading ? (
                <div className="text-center py-4"><div className="spinner-border text-success"></div></div>
            ) : listings.length == 0 ? (
                <div className="border rounded-3 p-5 text-center text-secondary">
                    No listings yet.
                    {!isApproved && <div className="small mt-2">You can save drafts now. Publishing unlocks after approval.</div>}
                </div>
            ) : (
                <div className="row g-3">
                    <div className="col-6 col-md-3">
                        <Link to="/landlord/listings" className="ia-stat">
                            <span className="ia-stat-number">{liveCount}</span>
                            <span>Live</span>
                        </Link>
                    </div>
                    <div className="col-6 col-md-3">
                        <Link to="/landlord/listings" className="ia-stat">
                            <span className="ia-stat-number">{draftCount}</span>
                            <span>Drafts</span>
                        </Link>
                    </div>
                    <div className="col-6 col-md-3">
                        <Link to="/landlord/listings" className="ia-stat">
                            <span className="ia-stat-number">{expiredCount}</span>
                            <span>Expired</span>
                        </Link>
                    </div>
                    <div className="col-6 col-md-3">
                        <Link to="/landlord/listings" className="ia-stat">
                            <span className="ia-stat-number">{rentedCount}</span>
                            <span>Rented</span>
                        </Link>
                    </div>
                </div>
            )}
        </div>
    )
}

export default LandlordDashboard
