import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../../utils/images'
import axios from 'axios'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

// Find any user, and suspend or unsuspend them
const AdminUsers = ({ onChange }) => {
    const [role, setrole] = useState("")
    const [onlySuspended, setonlySuspended] = useState(false)
    const [search, setsearch] = useState("")
    const [users, setusers] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [success, setsuccess] = useState("")
    const [busyId, setbusyId] = useState("")
    const [suspendingId, setsuspendingId] = useState("")
    const [reason, setreason] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadUsers = async () => {
        setloading(true)
        seterror("")
        try {
            let address = `${import.meta.env.VITE_BASE_URL}/admin/users?role=${role}&q=${encodeURIComponent(search)}`
            if (onlySuspended) address = address + "&suspended=true"
            let response = await axios.get(address, authHeader)
            setusers(response.data.data)
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load users")
        }
        setloading(false)
    }

    useEffect(() => {
        loadUsers()
    }, [role, onlySuspended])

    const suspend = async (user) => {
        seterror("")
        setsuccess("")
        if (reason.trim().length < 5) {
            seterror("Write a reason for the suspension")
            return
        }
        setbusyId(user._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/users/${user._id}/suspend`, { reason: reason }, authHeader)
            setsuccess(response.data.message)
            setsuspendingId("")
            setreason("")
            await loadUsers()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not suspend")
        }
        setbusyId("")
    }

    const unsuspend = async (user) => {
        seterror("")
        setsuccess("")
        setbusyId(user._id)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/users/${user._id}/unsuspend`, {}, authHeader)
            setsuccess(response.data.message)
            await loadUsers()
            if (onChange) onChange()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not unsuspend")
        }
        setbusyId("")
    }

    return (
        <div>
            {/* FILTERS */}
            <form className="d-flex flex-wrap gap-2 align-items-center mb-3" onSubmit={(e) => { e.preventDefault(); loadUsers() }}>
                <select className="form-select" style={{ maxWidth: 160 }} value={role} onChange={(e) => setrole(e.target.value)}>
                    <option value="">Everyone</option>
                    <option value="renter">Renters</option>
                    <option value="landlord">Landlords</option>
                    <option value="admin">Admins</option>
                </select>
                <input className="form-control" style={{ maxWidth: 280 }} placeholder="Name, email or phone" value={search} onChange={(e) => setsearch(e.target.value)} />
                <button type="submit" className="btn btn-outline-primary"><i className="bi bi-search"></i></button>
                <div className="form-check ms-2">
                    <input className="form-check-input" type="checkbox" id="onlySuspended" checked={onlySuspended} onChange={(e) => setonlySuspended(e.target.checked)} />
                    <label className="form-check-label small" htmlFor="onlySuspended">Suspended only</label>
                </div>
            </form>

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}
            {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

            {!loading && users.length == 0 && <div className="border rounded-3 p-5 text-center text-secondary">No users found.</div>}

            {!loading && users.map((user) => {
                const isBusy = busyId == user._id
                return (
                    <div key={user._id} className="ia-listing-row mb-2">
                        {user.photo && user.photo.secure_url ? (
                            <img src={smallPhoto(user.photo.secure_url, PHOTO_SIZE.avatar)} alt="" className="ia-avatar" />
                        ) : (
                            <span className="ia-step-icon ia-avatar">{user.firstname[0]}</span>
                        )}
                        <div className="flex-grow-1">
                            <div className="fw-semibold">
                                {user.firstname} {user.lastname}
                                <span className="badge text-bg-light border ms-2 text-capitalize">{user.role}</span>
                                {user.role == "landlord" && user.landlordStatus == "approved" && <i className="bi bi-patch-check-fill ia-doc-done ms-1" title="Verified"></i>}
                                {user.suspended && <span className="badge text-bg-dark ms-1">Suspended</span>}
                            </div>
                            <div className="small text-secondary">
                                {user.email} {user.phone && `· ${user.phone}`} · joined {new Date(user.createdAt).toLocaleDateString("en-NG")}
                                {!user.emailVerified && " · email not confirmed"}
                            </div>

                            {suspendingId == user._id && (
                                <div className="mt-2" style={{ maxWidth: 420 }}>
                                    <textarea
                                        className="form-control form-control-sm mb-2"
                                        rows="2"
                                        placeholder="Reason (they'll see this in an email)"
                                        value={reason}
                                        onChange={(e) => setreason(e.target.value)}
                                    ></textarea>
                                    <div className="d-flex gap-2">
                                        <button className="btn btn-sm btn-dark" disabled={isBusy} onClick={() => suspend(user)}>{isBusy ? "Suspending..." : "Suspend"}</button>
                                        <button className="btn btn-sm btn-outline-secondary" onClick={() => { setsuspendingId(""); setreason("") }}>Cancel</button>
                                    </div>
                                    {user.role == "landlord" && <div className="small text-secondary mt-1">Their live listings will be hidden until you unsuspend them.</div>}
                                </div>
                            )}
                        </div>
                        <div className="ia-listing-actions">
                            {user.role != "admin" && (
                                user.suspended ? (
                                    <button className="btn btn-sm btn-primary" disabled={isBusy} onClick={() => unsuspend(user)}>Unsuspend</button>
                                ) : (
                                    suspendingId != user._id && (
                                        <button className="btn btn-sm btn-outline-dark" disabled={isBusy} onClick={() => { setsuspendingId(user._id); setreason("") }}>
                                            <i className="bi bi-slash-circle me-1"></i>Suspend
                                        </button>
                                    )
                                )
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

export default AdminUsers
