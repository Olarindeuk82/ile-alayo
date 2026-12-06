import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../../utils/images'
import axios from 'axios'
import { Link } from 'react-router-dom'
import Cookies from 'universal-cookie'
import { formatNaira, perPeriod } from '../../utils/constants'

const cookies = new Cookies()

const STATUSES = [
    { value: "", label: "All" },
    { value: "active", label: "Live" },
    { value: "hidden", label: "Hidden" },
    { value: "rented", label: "Rented" },
    { value: "expired", label: "Expired" },
    { value: "draft", label: "Drafts" }
]

// Every listing on the site. Hide bad ones, restore ones hidden by mistake.
const AdminListings = ({ onChange }) => {
    const [status, setstatus] = useState("active")
    const [search, setsearch] = useState("")
    const [listings, setlistings] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [success, setsuccess] = useState("")
    const [busyId, setbusyId] = useState("")
    const [hidingId, sethidingId] = useState("")
    const [reason, setreason] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadListings = async () => {
        setloading(true)
        seterror("")
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/admin/listings?status=${status}&q=${encodeURIComponent(search)}`, authHeader)
            setlistings(response.data.data)
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load listings")
        }
        setloading(false)
    }

    useEffect(() => {
        loadListings()
    }, [status])

    const hide = async (listing) => {
        seterror("")
        setsuccess("")
        if (reason.trim().length < 5) {
            seterror("Write a reason the landlord will understand")
            return
        }
        setbusyId(listing._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/listings/${listing._id}/hide`, { reason: reason }, authHeader)
            setsuccess(response.data.message)
            sethidingId("")
            setreason("")
            await loadListings()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not hide")
        }
        setbusyId("")
    }

    const restore = async (listing) => {
        seterror("")
        setsuccess("")
        setbusyId(listing._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/listings/${listing._id}/restore`, {}, authHeader)
            setsuccess(response.data.message)
            await loadListings()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not restore")
        }
        setbusyId("")
    }

    return (
        <div>
            {/* FILTERS */}
            <form className="d-flex flex-wrap gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); loadListings() }}>
                <select className="form-select" style={{ maxWidth: 180 }} value={status} onChange={(e) => setstatus(e.target.value)}>
                    {STATUSES.map((item) => (
                        <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                </select>
                <input className="form-control" style={{ maxWidth: 280 }} placeholder="Search title or area" value={search} onChange={(e) => setsearch(e.target.value)} />
                <button type="submit" className="btn btn-outline-primary"><i className="bi bi-search"></i></button>
            </form>

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}
            {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

            {!loading && listings.length == 0 && <div className="border rounded-3 p-5 text-center text-secondary">No listings found.</div>}

            {!loading && listings.map((listing) => {
                const isBusy = busyId == listing._id
                const cover = listing.images.length > 0 ? smallPhoto(listing.images[0].secure_url, PHOTO_SIZE.thumb) : ""
                return (
                    <div key={listing._id} className="ia-listing-row mb-2">
                        <div className="ia-listing-thumb">
                            {cover ? <img src={cover} alt="" /> : <i className="bi bi-image text-secondary"></i>}
                        </div>
                        <div className="flex-grow-1">
                            <div className="d-flex flex-wrap gap-1 mb-1">
                                <span className="badge text-bg-light border">{listing.status}</span>
                                {listing.reportsCount > 0 && <span className="badge text-bg-warning">{listing.reportsCount} report(s)</span>}
                            </div>
                            <div className="fw-semibold">
                                {listing.status == "active" ? <Link to={`/listings/${listing._id}`} target="_blank">{listing.title}</Link> : listing.title}
                            </div>
                            <div className="small text-secondary">
                                {formatNaira(listing.rent)}{perPeriod(listing.rentPeriod)} · {listing.area}, {listing.state}
                                {listing.landlord && ` · ${listing.landlord.firstname} ${listing.landlord.lastname}`}
                            </div>
                            {listing.hiddenReason && <div className="small text-danger">Hidden: {listing.hiddenReason}</div>}

                            {hidingId == listing._id && (
                                <div className="mt-2" style={{ maxWidth: 420 }}>
                                    <textarea
                                        className="form-control form-control-sm mb-2"
                                        rows="2"
                                        placeholder="Reason for the landlord"
                                        value={reason}
                                        onChange={(e) => setreason(e.target.value)}
                                    ></textarea>
                                    <div className="d-flex gap-2">
                                        <button className="btn btn-sm btn-danger" disabled={isBusy} onClick={() => hide(listing)}>{isBusy ? "Hiding..." : "Hide listing"}</button>
                                        <button className="btn btn-sm btn-outline-secondary" onClick={() => { sethidingId(""); setreason("") }}>Cancel</button>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="ia-listing-actions">
                            {listing.status == "hidden" ? (
                                <button className="btn btn-sm btn-primary" disabled={isBusy} onClick={() => restore(listing)}>Restore</button>
                            ) : (
                                hidingId != listing._id && (
                                    <button className="btn btn-sm btn-outline-danger" disabled={isBusy} onClick={() => { sethidingId(listing._id); setreason("") }}>
                                        <i className="bi bi-eye-slash me-1"></i>Hide
                                    </button>
                                )
                            )}
                        </div>
                    </div>
                )
            })}
            {!loading && listings.length == 100 && <p className="small text-secondary">Showing the first 100. Use search to narrow it down.</p>}
        </div>
    )
}

export default AdminListings
