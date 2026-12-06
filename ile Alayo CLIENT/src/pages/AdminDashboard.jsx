import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSearchParams } from 'react-router-dom'
import Cookies from 'universal-cookie'
import AdminLandlords from '../components/admin/AdminLandlords'
import AdminReports from '../components/admin/AdminReports'
import AdminListings from '../components/admin/AdminListings'
import AdminUsers from '../components/admin/AdminUsers'

const cookies = new Cookies()

// The admin page has 4 sections. The open one is kept in the address (?section=reports),
// so refreshing the page stays on the same section.
const SECTIONS = [
    { key: "landlords", label: "Landlord approvals", icon: "bi-patch-check" },
    { key: "reports", label: "Reports", icon: "bi-flag" },
    { key: "listings", label: "Listings", icon: "bi-houses" },
    { key: "users", label: "Users", icon: "bi-people" }
]

const AdminDashboard = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const section = searchParams.get("section") || "landlords"

    const [stats, setstats] = useState(null)
    const [jobRunning, setjobRunning] = useState(false)
    const [jobMessage, setjobMessage] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const loadStats = async () => {
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/admin/stats`, authHeader)
            setstats(response.data.data)
        } catch (error) {
            console.log(error);
        }
    }

    useEffect(() => {
        loadStats()
    }, [])

    // Runs the 14-day check now (Vercel also runs it automatically every morning)
    const runDailyJob = async () => {
        setjobRunning(true)
        setjobMessage("")
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/admin/run-daily-job`, {}, authHeader)
            setjobMessage(response.data.message)
            loadStats()
        } catch (error) {
            console.log(error);
            setjobMessage(error.response?.data?.message || "Daily check failed")
        }
        setjobRunning(false)
    }

    // Small red number on a section tab
    const countFor = (key) => {
        if (!stats) return 0
        if (key == "landlords") return stats.pendingLandlords
        if (key == "reports") return stats.openReports
        return 0
    }

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h1 className="h3 mb-0">Admin</h1>
                <button className="btn btn-sm btn-outline-secondary" disabled={jobRunning} onClick={runDailyJob} title="Hides listings not confirmed for 14 days and sends reminder emails">
                    <i className="bi bi-clock-history me-1"></i>{jobRunning ? "Running..." : "Run 14-day check now"}
                </button>
            </div>
            {jobMessage && <div className="alert alert-info py-2 small">{jobMessage}</div>}

            {/* NUMBERS */}
            {stats && (
                <div className="row g-2 mb-4">
                    <div className="col-6 col-md-3"><div className="ia-stat"><span className="ia-stat-number">{stats.live}</span><span>Live listings</span></div></div>
                    <div className="col-6 col-md-3"><div className="ia-stat"><span className="ia-stat-number">{stats.rented}</span><span>Rented</span></div></div>
                    <div className="col-6 col-md-3"><div className="ia-stat"><span className="ia-stat-number">{stats.landlords}</span><span>Landlords</span></div></div>
                    <div className="col-6 col-md-3"><div className="ia-stat"><span className="ia-stat-number">{stats.renters}</span><span>Renters</span></div></div>
                </div>
            )}

            {/* SECTION TABS */}
            <ul className="nav nav-pills ia-tabs mb-4 flex-nowrap overflow-auto">
                {SECTIONS.map((item) => (
                    <li className="nav-item" key={item.key}>
                        <button
                            className={`nav-link text-nowrap ${section == item.key ? "active" : ""}`}
                            onClick={() => setSearchParams({ section: item.key })}
                        >
                            <i className={`bi ${item.icon} me-1`}></i>{item.label}
                            {countFor(item.key) > 0 && <span className="badge rounded-pill text-bg-danger ms-2">{countFor(item.key)}</span>}
                        </button>
                    </li>
                ))}
            </ul>

            {/* THE OPEN SECTION. onChange refreshes the numbers after an action. */}
            {section == "landlords" && <AdminLandlords onChange={loadStats} />}
            {section == "reports" && <AdminReports onChange={loadStats} />}
            {section == "listings" && <AdminListings onChange={loadStats} />}
            {section == "users" && <AdminUsers onChange={loadStats} />}
        </div>
    )
}

export default AdminDashboard
