import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../../utils/images'
import axios from 'axios'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

const TABS = [
    { status: "pending", label: "Waiting for review" },
    { status: "approved", label: "Approved" },
    { status: "rejected", label: "Rejected" }
]

// Landlord verification: review documents, approve or reject
const AdminLandlords = ({ onChange }) => {
    const [tab, settab] = useState("pending")
    const [landlords, setlandlords] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [success, setsuccess] = useState("")

    const [busyId, setbusyId] = useState("")          // landlord being approved/rejected
    const [rejectingId, setrejectingId] = useState("") // landlord whose reject box is open
    const [reason, setreason] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadLandlords = async (status) => {
        setloading(true)
        seterror("")
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/admin/landlords?status=${status}`, authHeader)
            setlandlords(response.data.data)
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load landlords")
        }
        setloading(false)
    }

    // Reload the list whenever the tab changes
    useEffect(() => {
        loadLandlords(tab)
    }, [tab])

    const changeTab = (status) => {
        setsuccess("")
        setrejectingId("")
        settab(status)
    }

    // Opens a document in a new tab using a private link that lasts 10 minutes
    const openDocument = async (landlordId, docId) => {
        // We open the tab first, before waiting for the API,
        // otherwise the browser treats it as a pop-up and blocks it
        const newTab = window.open("", "_blank")
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/admin/landlords/${landlordId}/documents/${docId}`, authHeader)
            newTab.location.href = response.data.data.url
        } catch (error) {
            console.log(error);
            newTab.close()
            seterror(error.response?.data?.message || "Could not open the document")
        }
    }

    const approve = async (landlord) => {
        seterror("")
        setsuccess("")
        setbusyId(landlord.id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/landlords/${landlord.id}/approve`, {}, authHeader)
            setsuccess(response.data.message)
            removeFromList(landlord.id)
            if (onChange) onChange() // update the numbers at the top
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not approve")
        }
        setbusyId("")
    }

    const reject = async (landlord) => {
        seterror("")
        setsuccess("")
        if (reason.trim().length < 5) {
            seterror("Write a short reason so the landlord knows what to fix")
            return
        }
        setbusyId(landlord.id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/landlords/${landlord.id}/reject`, { reason: reason }, authHeader)
            setsuccess(response.data.message)
            setrejectingId("")
            setreason("")
            removeFromList(landlord.id)
            if (onChange) onChange() // update the numbers at the top
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not reject")
        }
        setbusyId("")
    }

    // After a decision, the landlord leaves the "waiting" list
    const removeFromList = (id) => {
        let newList = []
        for (let i = 0; i < landlords.length; i++) {
            if (landlords[i].id != id) newList.push(landlords[i])
        }
        setlandlords(newList)
    }

    const docLabel = (kind) => {
        return kind == "id" ? "Photo ID" : "Proof of ownership"
    }

    return (
        <div>
            <p className="text-secondary mb-3">Review landlord documents. Approved landlords can publish listings with a verified badge.</p>

            {/* TABS */}
            <ul className="nav nav-pills ia-tabs mb-4">
                {TABS.map((item) => (
                    <li className="nav-item" key={item.status}>
                        <button
                            className={`nav-link ${tab == item.status ? "active" : ""}`}
                            onClick={() => changeTab(item.status)}
                        >
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}

            {loading && (
                <div className="text-center py-5"><div className="spinner-border text-success"></div></div>
            )}

            {!loading && landlords.length == 0 && (
                <div className="border rounded-3 p-5 text-center text-secondary">
                    {tab == "pending" ? "No one is waiting for review. 🎉" : "Nothing here yet."}
                </div>
            )}

            {/* LANDLORD CARDS */}
            {!loading && landlords.map((landlord) => (
                <div key={landlord.id} className="ia-doc-card flex-column flex-md-row align-items-md-start mb-3">

                    {/* WHO */}
                    <div className="d-flex gap-3 flex-grow-1">
                        {landlord.photo?.secure_url ? (
                            <img src={smallPhoto(landlord.photo.secure_url, PHOTO_SIZE.avatar)} alt="" style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
                        ) : (
                            <span className="ia-step-icon" style={{ width: 48, height: 48, fontSize: 16 }}>
                                {(landlord.firstname[0] + landlord.lastname[0]).toUpperCase()}
                            </span>
                        )}
                        <div>
                            <div className="fw-semibold">{landlord.firstname} {landlord.lastname}</div>
                            <div className="small text-secondary">{landlord.email}</div>
                            <div className="small text-secondary">{landlord.phone || "No phone"}</div>
                            {landlord.submittedAt && (
                                <div className="small text-secondary">Submitted {new Date(landlord.submittedAt).toLocaleString("en-NG")}</div>
                            )}
                            {landlord.rejectionReason && (
                                <div className="small text-danger mt-1">Reason: {landlord.rejectionReason}</div>
                            )}

                            {/* DOCUMENT BUTTONS */}
                            <div className="d-flex flex-wrap gap-2 mt-2">
                                {landlord.docs.map((doc) => (
                                    <button key={doc.id} className="btn btn-sm btn-outline-secondary" onClick={() => openDocument(landlord.id, doc.id)}>
                                        <i className={`bi ${doc.format == "pdf" ? "bi-file-earmark-pdf" : "bi-image"} me-1`}></i>
                                        {docLabel(doc.kind)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* DECISION (only for people waiting) */}
                    {tab == "pending" && (
                        <div className="ia-decision mt-3 mt-md-0">
                            {rejectingId == landlord.id ? (
                                <>
                                    <textarea
                                        className="form-control form-control-sm mb-2"
                                        rows="3"
                                        placeholder="e.g. The ID photo is blurry. Please upload a clearer one."
                                        value={reason}
                                        onChange={(e) => setreason(e.target.value)}
                                    ></textarea>
                                    <div className="d-flex gap-2">
                                        <button className="btn btn-sm btn-danger flex-grow-1" disabled={busyId == landlord.id} onClick={() => reject(landlord)}>
                                            {busyId == landlord.id ? "Sending..." : "Send rejection"}
                                        </button>
                                        <button className="btn btn-sm btn-outline-secondary" onClick={() => { setrejectingId(""); setreason("") }}>Cancel</button>
                                    </div>
                                </>
                            ) : (
                                <div className="d-flex gap-2">
                                    <button className="btn btn-sm btn-primary flex-grow-1" disabled={busyId == landlord.id} onClick={() => approve(landlord)}>
                                        <i className="bi bi-check-lg me-1"></i>{busyId == landlord.id ? "Approving..." : "Approve"}
                                    </button>
                                    <button className="btn btn-sm btn-outline-danger" disabled={busyId == landlord.id} onClick={() => { setrejectingId(landlord.id); setreason("") }}>
                                        Reject
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}

export default AdminLandlords
