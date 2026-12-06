import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import { PROPERTY_TYPES, formatNaira, perPeriod } from '../utils/constants'
import ConfirmBox from '../components/ConfirmBox'

const cookies = new Cookies()

// "mini-flat" -> "Mini flat"
const typeLabel = (value) => {
    for (let i = 0; i < PROPERTY_TYPES.length; i++) {
        if (PROPERTY_TYPES[i].value == value) return PROPERTY_TYPES[i].label
    }
    return value
}

// Coloured label for each status
const StatusBadge = ({ listing }) => {
    if (listing.status == "active") {
        return <span className="badge ia-badge-live">Live · {listing.daysLeft} day{listing.daysLeft == 1 ? "" : "s"} left</span>
    }
    if (listing.status == "expired") {
        return <span className="badge text-bg-warning">Expired</span>
    }
    if (listing.status == "hidden") {
        return <span className="badge text-bg-danger">Hidden by our team</span>
    }
    if (listing.status == "rented") {
        return <span className="badge text-bg-dark"><i className="bi bi-key me-1"></i>Rented</span>
    }
    return <span className="badge text-bg-secondary">Draft</span>
}

const MyListings = () => {
    const location = useLocation()
    const user = useSelector(state => state.user)
    const isApproved = user.landlordStatus == "approved"

    const [listings, setlistings] = useState([])
    const [loading, setloading] = useState(true)
    const [busyId, setbusyId] = useState("")
    const [error, seterror] = useState("")
    // Message sent from the form page after saving, e.g. "Your listing is live"
    const [success, setsuccess] = useState(location.state?.message || "")
    // The "Are you sure?" box. null when closed, otherwise { type: "delete" or "rented", listing }
    const [confirmBox, setconfirmBox] = useState(null)

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadListings = async () => {
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/listings/mine`, authHeader)
            setlistings(response.data.data)
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load your listings")
        }
        setloading(false)
    }

    useEffect(() => {
        loadListings()
    }, [])

    // Asks first, because it messages every renter who chatted about this home
    const markRented = (listing) => {
        setconfirmBox({ type: "rented", listing: listing })
    }

    // Runs publish, unpublish, confirm or rented, then reloads the list
    const runAction = async (listing, action) => {
        seterror("")
        setsuccess("")
        setbusyId(listing._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/listings/${listing._id}/${action}`, {}, authHeader)
            setsuccess(response.data.message)
            await loadListings()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Something went wrong, try again")
        }
        setbusyId("")
    }

    // Asks first, because deleting can't be undone
    const deleteListing = (listing) => {
        setconfirmBox({ type: "delete", listing: listing })
    }

    // Runs when the main button in the "Are you sure?" box is clicked
    const confirmAction = () => {
        const box = confirmBox
        setconfirmBox(null) // close the box first
        if (box.type == "delete") {
            removeListing(box.listing)
        }
        if (box.type == "rented") {
            runAction(box.listing, "rented")
        }
    }

    const removeListing = async (listing) => {
        seterror("")
        setsuccess("")
        setbusyId(listing._id)
        try {
            let response = await axios.delete(`${import.meta.env.VITE_BASE_URL}/listings/${listing._id}`, authHeader)
            setsuccess(response.data.message)
            await loadListings()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not delete, try again")
        }
        setbusyId("")
    }

    return (
        <div className="container py-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
                <h1 className="h3 mb-0">My listings</h1>
                {user.emailVerified && (
                    <Link to="/landlord/listings/new" className="btn btn-primary">
                        <i className="bi bi-plus-lg me-1"></i>New listing
                    </Link>
                )}
            </div>

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}

            {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

            {!loading && listings.length == 0 && (
                <div className="border rounded-3 p-5 text-center">
                    <span className="ia-step-icon mb-3"><i className="bi bi-houses"></i></span>
                    <h2 className="h5">No listings yet</h2>
                    <p className="text-secondary">Add your first apartment. It takes about 5 minutes.</p>
                    {user.emailVerified && <Link to="/landlord/listings/new" className="btn btn-primary">Add a listing</Link>}
                </div>
            )}

            {/* LISTING CARDS */}
            {!loading && listings.map((listing) => {
                const isBusy = busyId == listing._id
                const cover = listing.images.length > 0 ? smallPhoto(listing.images[0].secure_url, PHOTO_SIZE.thumb) : ""
                const needsConfirm = listing.status == "expired" || (listing.status == "active" && listing.daysLeft <= 4)

                return (
                    <div key={listing._id} className="ia-listing-row mb-3">
                        {/* PHOTO */}
                        <div className="ia-listing-thumb">
                            {cover ? <img src={cover} alt="" /> : <i className="bi bi-image text-secondary fs-2"></i>}
                        </div>

                        {/* DETAILS */}
                        <div className="flex-grow-1">
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                <StatusBadge listing={listing} />
                                {listing.openReports > 0 && <span className="badge text-bg-light border">{listing.openReports} open report(s)</span>}
                            </div>
                            <div className="fw-semibold">{listing.title}</div>
                            <div className="small text-secondary">
                                {typeLabel(listing.type)} · {listing.bedrooms} bed · {listing.area}, {listing.state}
                            </div>
                            <div className="ia-price mt-1">{formatNaira(listing.rent)}<span className="small text-secondary fw-normal"> {perPeriod(listing.rentPeriod)}</span></div>

                            {listing.status == "hidden" && listing.hiddenReason && (
                                <div className="small text-danger mt-1">Reason: {listing.hiddenReason}</div>
                            )}
                            {listing.status == "expired" && (
                                <div className="small text-secondary mt-1">Hidden from renters because it wasn't confirmed for 14 days.</div>
                            )}
                            {listing.status == "rented" && listing.rentedAt && (
                                <div className="small text-secondary mt-1">Rented {new Date(listing.rentedAt).toLocaleDateString("en-NG")}. Vacant again? Click Relist.</div>
                            )}
                        </div>

                        {/* BUTTONS */}
                        <div className="ia-listing-actions">
                            {needsConfirm && isApproved && (
                                <button className="btn btn-sm btn-primary" disabled={isBusy} onClick={() => runAction(listing, "confirm")}>
                                    <i className="bi bi-check2-circle me-1"></i>Still available
                                </button>
                            )}
                            {listing.status == "draft" && (
                                <button
                                    className="btn btn-sm btn-primary"
                                    disabled={isBusy || !isApproved}
                                    title={isApproved ? "" : "Publishing unlocks after verification"}
                                    onClick={() => runAction(listing, "publish")}
                                >
                                    Publish
                                </button>
                            )}
                            <Link to={`/landlord/listings/${listing._id}/edit`} className={`btn btn-sm btn-outline-secondary ${isBusy ? "disabled" : ""}`}>
                                Edit
                            </Link>
                            {(listing.status == "active" || listing.status == "expired") && (
                                <button className="btn btn-sm btn-outline-dark" disabled={isBusy} onClick={() => markRented(listing)}>
                                    <i className="bi bi-key me-1"></i>Mark as rented
                                </button>
                            )}
                            {listing.status == "rented" && (
                                <button
                                    className="btn btn-sm btn-primary"
                                    disabled={isBusy || !isApproved}
                                    title={isApproved ? "Put it back on the site" : "Publishing unlocks after verification"}
                                    onClick={() => runAction(listing, "publish")}
                                >
                                    <i className="bi bi-arrow-repeat me-1"></i>Relist
                                </button>
                            )}
                            {listing.status == "active" && (
                                <button className="btn btn-sm btn-outline-secondary" disabled={isBusy} onClick={() => runAction(listing, "unpublish")}>
                                    Unpublish
                                </button>
                            )}
                            <button className="btn btn-sm btn-outline-danger" disabled={isBusy} onClick={() => deleteListing(listing)}>
                                <i className="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                )
            })}

            {/* ===== "ARE YOU SURE?" BOX ===== */}
            {confirmBox && confirmBox.type == "delete" && (
                <ConfirmBox
                    listing={confirmBox.listing}
                    icon="bi-trash"
                    danger={true}
                    title="Delete this listing?"
                    message="The listing and all its photos will be removed for good. This can't be undone. If the home is just taken, use Mark as rented instead, so you can relist it later."
                    confirmText="Delete for good"
                    cancelText="Keep it"
                    onConfirm={confirmAction}
                    onCancel={() => setconfirmBox(null)}
                />
            )}
            {confirmBox && confirmBox.type == "rented" && (
                <ConfirmBox
                    listing={confirmBox.listing}
                    icon="bi-key"
                    danger={false}
                    title="Mark as rented?"
                    message="It will be taken off the site, and renters who messaged you about it will get a short note. You can relist it any time."
                    confirmText="Yes, it's rented"
                    cancelText="Not yet"
                    onConfirm={confirmAction}
                    onCancel={() => setconfirmBox(null)}
                />
            )}

            {!loading && listings.length > 0 && (
                <p className="small text-secondary">
                    Live listings stay up for 14 days. We'll email you 2 days before, so you can confirm it's still available.
                </p>
            )}
        </div>
    )
}

export default MyListings
