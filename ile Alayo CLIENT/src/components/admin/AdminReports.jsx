import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import Cookies from 'universal-cookie'
import { reportReasonLabel, timeAgo } from '../../utils/constants'

const cookies = new Cookies()

const TABS = [
    { status: "open", label: "Open" },
    { status: "resolved", label: "Resolved" },
    { status: "dismissed", label: "Dismissed" }
]

// Reports from renters. Hide the listing, or dismiss the report if nothing is wrong.
const AdminReports = ({ onChange }) => {
    const [tab, settab] = useState("open")
    const [reports, setreports] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [success, setsuccess] = useState("")
    const [busyId, setbusyId] = useState("")
    const [hidingId, sethidingId] = useState("")   // report whose "hide listing" box is open
    const [reason, setreason] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadReports = async () => {
        setloading(true)
        seterror("")
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/admin/reports?status=${tab}`, authHeader)
            setreports(response.data.data)
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load reports")
        }
        setloading(false)
    }

    useEffect(() => {
        loadReports()
    }, [tab])

    const dismiss = async (report) => {
        seterror("")
        setsuccess("")
        setbusyId(report._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/reports/${report._id}/dismiss`, {}, authHeader)
            setsuccess(response.data.message)
            await loadReports()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not dismiss")
        }
        setbusyId("")
    }

    // Hiding the listing also closes every open report about it
    const hideListing = async (report) => {
        seterror("")
        setsuccess("")
        if (reason.trim().length < 5) {
            seterror("Write a reason the landlord will understand")
            return
        }
        setbusyId(report._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/listings/${report.listing._id}/hide`, { reason: reason }, authHeader)
            setsuccess(response.data.message)
            sethidingId("")
            setreason("")
            await loadReports()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not hide the listing")
        }
        setbusyId("")
    }

    return (
        <div>
            <p className="text-secondary mb-3">Renters report homes that look fake, ask for money before viewing, or are already rented.</p>

            <ul className="nav nav-pills ia-tabs ia-subtabs mb-3">
                {TABS.map((item) => (
                    <li className="nav-item" key={item.status}>
                        <button className={`nav-link ${tab == item.status ? "active" : ""}`} onClick={() => { settab(item.status); setsuccess("") }}>
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}
            {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

            {!loading && reports.length == 0 && (
                <div className="border rounded-3 p-5 text-center text-secondary">
                    {tab == "open" ? "No open reports. 🎉" : "Nothing here yet."}
                </div>
            )}

            {!loading && reports.map((report) => {
                const listing = report.listing
                const isBusy = busyId == report._id
                return (
                    <div key={report._id} className="ia-doc-card flex-column flex-md-row align-items-md-start mb-3">
                        <div className="flex-grow-1">
                            <div className="d-flex flex-wrap gap-2 mb-1">
                                <span className="badge text-bg-danger">{reportReasonLabel(report.reason)}</span>
                                <span className="small text-secondary">{timeAgo(report.createdAt)}</span>
                            </div>

                            {/* THE LISTING */}
                            {listing ? (
                                <div className="fw-semibold">
                                    {listing.status == "active" ? (
                                        <Link to={`/listings/${listing._id}`} target="_blank">{listing.title} <i className="bi bi-box-arrow-up-right small"></i></Link>
                                    ) : (
                                        listing.title
                                    )}
                                    <span className="badge text-bg-light border ms-2">{listing.status}</span>
                                    {listing.reportsCount > 1 && <span className="badge text-bg-warning ms-1">{listing.reportsCount} reports</span>}
                                </div>
                            ) : (
                                <div className="fw-semibold text-secondary">Listing deleted</div>
                            )}
                            {listing && listing.landlord && (
                                <div className="small text-secondary">
                                    Landlord: {listing.landlord.firstname} {listing.landlord.lastname} ({listing.landlord.email})
                                    {listing.landlord.suspended && <span className="badge text-bg-dark ms-1">Suspended</span>}
                                </div>
                            )}

                            {/* WHO REPORTED AND WHAT THEY SAID */}
                            <div className="small mt-2">
                                <span className="text-secondary">Reported by </span>
                                {report.reporter ? `${report.reporter.firstname} ${report.reporter.lastname} (${report.reporter.email})` : "deleted user"}
                            </div>
                            {report.details && <div className="small mt-1 p-2 bg-light rounded">"{report.details}"</div>}
                            {report.resolution && <div className="small text-secondary mt-1">Outcome: {report.resolution}</div>}
                        </div>

                        {/* ACTIONS (open reports only) */}
                        {tab == "open" && listing && (
                            <div className="ia-decision mt-3 mt-md-0">
                                {hidingId == report._id ? (
                                    <>
                                        <textarea
                                            className="form-control form-control-sm mb-2"
                                            rows="3"
                                            placeholder="Reason for the landlord, e.g. Several renters said you asked for payment before viewing."
                                            value={reason}
                                            onChange={(e) => setreason(e.target.value)}
                                        ></textarea>
                                        <div className="d-flex gap-2">
                                            <button className="btn btn-sm btn-danger flex-grow-1" disabled={isBusy} onClick={() => hideListing(report)}>
                                                {isBusy ? "Hiding..." : "Hide listing"}
                                            </button>
                                            <button className="btn btn-sm btn-outline-secondary" onClick={() => { sethidingId(""); setreason("") }}>Cancel</button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="d-flex gap-2">
                                        {listing.status != "hidden" && (
                                            <button className="btn btn-sm btn-danger flex-grow-1" disabled={isBusy} onClick={() => { sethidingId(report._id); setreason("") }}>
                                                <i className="bi bi-eye-slash me-1"></i>Hide listing
                                            </button>
                                        )}
                                        <button className="btn btn-sm btn-outline-secondary flex-grow-1" disabled={isBusy} onClick={() => dismiss(report)}>
                                            Dismiss
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

export default AdminReports
