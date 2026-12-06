import React, { useEffect, useState } from 'react'
import ShareButtons from '../components/ShareButtons'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { MapContainer, Circle } from 'react-leaflet'
import MapTiles from '../components/MapTiles'
import Cookies from 'universal-cookie'
import { REPORT_REASONS, formatNaira, perPeriod, periodCount, timeAgo, typeLabel } from '../utils/constants'
import { useFavourites } from '../utils/useFavourites'

const cookies = new Cookies()

const ListingDetails = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const user = useSelector(state => state.user)

    const [listing, setlisting] = useState(null)
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [photoIndex, setphotoIndex] = useState(0)   // which photo is showing
    const [note, setnote] = useState("")
    const { isSaved, toggleSave } = useFavourites()

    // The "message landlord" box
    const [showMessageBox, setshowMessageBox] = useState(false)
    const [messageText, setmessageText] = useState("Hello, is this home still available? I'd like to come and inspect it.")
    const [sending, setsending] = useState(false)

    // The "report this listing" box
    const [showReport, setshowReport] = useState(false)
    const [reportReason, setreportReason] = useState("")
    const [reportDetails, setreportDetails] = useState("")
    const [reportNote, setreportNote] = useState("")
    const [reporting, setreporting] = useState(false)

    useEffect(() => {
        const loadListing = async () => {
            setloading(true)
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/listings/${id}`)
                setlisting(response.data.data)
                setphotoIndex(0)
            } catch (error) {
                console.log(error);
                seterror(error.response?.data?.message || "Could not load this home")
            }
            setloading(false)
        }
        loadListing()
    }, [id])

    // Messaging needs a renter account. Guests are sent to log in, then brought back here.
    const canMessage = () => {
        if (!user) {
            navigate("/login", { state: { from: location.pathname } })
            return false
        }
        if (user.role != "renter") {
            setnote("Only renter accounts can message landlords.")
            return false
        }
        if (!user.emailVerified) {
            setnote("Confirm your email first. Check your inbox for the link.")
            return false
        }
        return true
    }

    const saveHome = async () => {
        setnote("")
        const problem = await toggleSave(listing._id)
        if (problem) setnote(problem)
    }

    const openMessageBox = () => {
        setnote("")
        if (!canMessage()) return
        setshowMessageBox(true)
    }

    // Sends the first message. The API starts the chat (or adds to the existing one).
    const sendMessage = async (e) => {
        e.preventDefault()
        if (!messageText.trim()) return
        setsending(true)
        setnote("")
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/conversations`, {
                listingId: listing._id,
                text: messageText
            }, {
                headers: { Authorization: `Bearer ${cookies.get("token")}` }
            })
            navigate(`/messages/${response.data.data.conversationId}`)
        } catch (error) {
            console.log(error);
            setnote(error.response?.data?.message || "Could not send, try again")
        }
        setsending(false)
    }

    const openReport = () => {
        if (!user) {
            navigate("/login", { state: { from: location.pathname } })
            return
        }
        setreportNote("")
        setshowReport(true)
    }

    const sendReport = async (e) => {
        e.preventDefault()
        if (!reportReason) {
            setreportNote("Choose a reason")
            return
        }
        setreporting(true)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/listings/${listing._id}/report`, {
                reason: reportReason,
                details: reportDetails
            }, {
                headers: { Authorization: `Bearer ${cookies.get("token")}` }
            })
            setshowReport(false)
            setreportNote(response.data.message)
        } catch (error) {
            console.log(error);
            setreportNote(error.response?.data?.message || "Could not send, try again")
        }
        setreporting(false)
    }

    // Go back to the search (with its filters). If they opened this link directly, go to Find a home.
    const goBack = () => {
        if (location.key == "default") {
            navigate("/listings")
        } else {
            navigate(-1)
        }
    }

    const nextPhoto = () => {
        if (photoIndex < listing.images.length - 1) {
            setphotoIndex(photoIndex + 1)
        } else {
            setphotoIndex(0) // back to the first
        }
    }

    const previousPhoto = () => {
        if (photoIndex > 0) {
            setphotoIndex(photoIndex - 1)
        } else {
            setphotoIndex(listing.images.length - 1) // jump to the last
        }
    }

    if (loading) {
        return <div className="container py-5 text-center"><div className="spinner-border text-success"></div></div>
    }

    if (error || !listing) {
        return (
            <div className="container py-5 text-center">
                <span className="ia-step-icon mb-3"><i className="bi bi-house-x"></i></span>
                <h1 className="h4">{error || "This home is no longer available"}</h1>
                <p className="text-secondary">It may have been rented out or taken down by the landlord.</p>
                <Link to="/listings" className="btn btn-primary">Find other homes</Link>
            </div>
        )
    }

    const coordinates = listing.approxLocation.coordinates // [longitude, latitude]
    const mapCenter = [coordinates[1], coordinates[0]]

    // Only show the fees that aren't zero
    let feeRows = []
    if (listing.fees.caution > 0) feeRows.push({ name: "Caution fee", amount: listing.fees.caution })
    if (listing.fees.agreement > 0) feeRows.push({ name: "Agreement fee", amount: listing.fees.agreement })
    if (listing.fees.agency > 0) feeRows.push({ name: "Agency fee", amount: listing.fees.agency })
    if (listing.fees.inspection > 0) feeRows.push({ name: "Inspection fee", amount: listing.fees.inspection })

    return (
        <div className="container py-4">
            <button className="btn btn-link p-0 text-decoration-none small" onClick={goBack}>
                <i className="bi bi-arrow-left me-1"></i>Back to results
            </button>

            <div className="row g-4 mt-1">
                {/* ===== LEFT: photos, details, map ===== */}
                <div className="col-lg-8">

                    {/* PHOTOS */}
                    <div className="ia-gallery">
                        {listing.images.length > 0 ? (
                            <img src={smallPhoto(listing.images[photoIndex].secure_url, PHOTO_SIZE.full)} alt={`${listing.title} photo ${photoIndex + 1}`} />
                        ) : (
                            <i className="bi bi-image fs-1 text-secondary"></i>
                        )}
                        {listing.images.length > 1 && (
                            <>
                                <button className="ia-gallery-btn left" onClick={previousPhoto} aria-label="Previous photo"><i className="bi bi-chevron-left"></i></button>
                                <button className="ia-gallery-btn right" onClick={nextPhoto} aria-label="Next photo"><i className="bi bi-chevron-right"></i></button>
                                <span className="ia-gallery-count">{photoIndex + 1} / {listing.images.length}</span>
                            </>
                        )}
                    </div>
                    {listing.images.length > 1 && (
                        <div className="ia-thumbs">
                            {listing.images.map((image, index) => (
                                <button key={image.public_id} className={`ia-thumb ${index == photoIndex ? "active" : ""}`} onClick={() => setphotoIndex(index)}>
                                    <img src={smallPhoto(image.secure_url, PHOTO_SIZE.thumb)} alt="" loading="lazy" />
                                </button>
                            ))}
                        </div>
                    )}

                    {/* TITLE AND FACTS */}
                    <div className="mt-4">
                        <span className="badge text-bg-light border mb-2">{typeLabel(listing.type)}</span>
                        <h1 className="h3">{listing.title}</h1>
                        <div className="text-secondary">
                            <i className="bi bi-geo-alt me-1"></i>{listing.area}, {listing.city}, {listing.state}
                        </div>
                        <div className="ia-card-facts mt-2">
                            <span><i className="bi bi-door-closed me-1"></i>{listing.bedrooms} bedroom{listing.bedrooms == 1 ? "" : "s"}</span>
                            <span><i className="bi bi-droplet me-1"></i>{listing.bathrooms} bathroom{listing.bathrooms == 1 ? "" : "s"}</span>
                            <span><i className="bi bi-clock me-1"></i>Listed {timeAgo(listing.publishedAt)}</span>
                        </div>
                    </div>

                    {/* DESCRIPTION */}
                    <div className="ia-form-section mt-4">
                        <h2 className="h6 ia-form-title">About this home</h2>
                        {/* white-space keeps the landlord's line breaks */}
                        <p className="mb-0" style={{ whiteSpace: "pre-line" }}>{listing.description}</p>
                    </div>

                    {/* MAP: a circle around the general area, never the exact spot */}
                    <div className="ia-form-section">
                        <h2 className="h6 ia-form-title">Location</h2>
                        <MapContainer center={mapCenter} zoom={14} scrollWheelZoom={false} className="ia-map">
                            <MapTiles />
                            <Circle center={mapCenter} radius={500} pathOptions={{ color: "#1F6F50", fillColor: "#1F6F50", fillOpacity: 0.15 }} />
                        </MapContainer>
                        <small className="text-secondary d-block mt-2">
                            The home is somewhere inside this circle. The landlord shares the exact address when you message them.
                        </small>
                    </div>
                </div>

                {/* ===== RIGHT: price, buttons, landlord ===== */}
                <div className="col-lg-4">
                    <div className="ia-side-card">
                        <div className="ia-price fs-3">{formatNaira(listing.rent)}<span className="fs-6 text-secondary fw-normal"> {perPeriod(listing.rentPeriod)}</span></div>
                        {listing.minStay > 1 && (
                            <div className="small text-secondary mt-1">Minimum stay: {periodCount(listing.minStay, listing.rentPeriod)}</div>
                        )}

                        {/* MONEY BREAKDOWN */}
                        <div className="ia-fees mt-3">
                            <div className="d-flex justify-content-between"><span>Rent ({periodCount(listing.minStay, listing.rentPeriod)})</span><span>{formatNaira(listing.rent * (listing.minStay || 1))}</span></div>
                            {feeRows.map((fee) => (
                                <div key={fee.name} className="d-flex justify-content-between"><span>{fee.name}</span><span>{formatNaira(fee.amount)}</span></div>
                            ))}
                            <div className="d-flex justify-content-between ia-fees-total">
                                <span>Total to move in</span><span>{formatNaira(listing.totalUpfront)}</span>
                            </div>
                        </div>

                        {/* BUTTONS */}
                        {showMessageBox ? (
                            <form className="mt-3" onSubmit={sendMessage}>
                                <label className="ia-label">Your message</label>
                                <textarea
                                    className="form-control"
                                    rows="4"
                                    maxLength={2000}
                                    value={messageText}
                                    onChange={(e) => setmessageText(e.target.value)}
                                ></textarea>
                                <div className="d-flex gap-2 mt-2">
                                    <button type="submit" className="btn btn-primary flex-grow-1" disabled={sending || !messageText.trim()}>
                                        {sending ? "Sending..." : "Send"}
                                    </button>
                                    <button type="button" className="btn btn-outline-secondary" onClick={() => setshowMessageBox(false)}>Cancel</button>
                                </div>
                                <small className="text-secondary d-block mt-2">
                                    Once you message, you'll see the full address and the landlord's phone number in the chat.
                                </small>
                            </form>
                        ) : (
                            <button className="btn btn-primary w-100 mt-3" onClick={openMessageBox}>
                                <i className="bi bi-chat-dots me-1"></i>Message landlord
                            </button>
                        )}
                        {(!user || user.role == "renter") && (
                            <button className={`btn w-100 mt-2 ${isSaved(listing._id) ? "btn-primary" : "btn-outline-primary"}`} onClick={saveHome}>
                                <i className={`bi ${isSaved(listing._id) ? "bi-heart-fill" : "bi-heart"} me-1`}></i>
                                {isSaved(listing._id) ? "Saved" : "Save"}
                            </button>
                        )}
                        {note && <div className="small text-secondary mt-2">{note}</div>}
                        {!user && <div className="small text-secondary mt-2">You'll need a free account to message or save.</div>}

                        {/* SHARE (everyone, even without an account) */}
                        <ShareButtons listing={listing} />
                    </div>

                    {/* LANDLORD */}
                    {listing.landlord && (
                        <div className="ia-side-card mt-3 d-flex align-items-center gap-3">
                            {listing.landlord.photo ? (
                                <img src={smallPhoto(listing.landlord.photo, PHOTO_SIZE.avatar)} alt="" className="ia-avatar-lg" />
                            ) : (
                                <span className="ia-step-icon">{listing.landlord.name[0]}</span>
                            )}
                            <div>
                                <div className="fw-semibold">{listing.landlord.name}</div>
                                {listing.landlord.verified && (
                                    <div className="small ia-doc-done"><i className="bi bi-patch-check-fill me-1"></i>Verified landlord</div>
                                )}
                                <div className="small text-secondary">On Ilé Aláyọ̀ since {new Date(listing.landlord.memberSince).getFullYear()}</div>
                            </div>
                        </div>
                    )}

                    {/* SAFETY */}
                    <div className="alert alert-light border small mt-3">
                        <div className="fw-semibold mb-1"><i className="bi bi-shield-check me-1"></i>Stay safe</div>
                        Always inspect the home in person, and never pay any money before you've seen it
                        and met the landlord or agent.
                    </div>

                    {/* REPORT (renters and visitors) */}
                    {(!user || user.role == "renter") && (
                        <div className="small">
                            {showReport ? (
                                <form className="ia-side-card" onSubmit={sendReport}>
                                    <div className="fw-semibold mb-2"><i className="bi bi-flag me-1"></i>Report this home</div>
                                    {REPORT_REASONS.map((item) => (
                                        <div className="form-check" key={item.value}>
                                            <input
                                                className="form-check-input"
                                                type="radio"
                                                name="reason"
                                                id={`reason-${item.value}`}
                                                value={item.value}
                                                checked={reportReason == item.value}
                                                onChange={(e) => setreportReason(e.target.value)}
                                            />
                                            <label className="form-check-label" htmlFor={`reason-${item.value}`}>{item.label}</label>
                                        </div>
                                    ))}
                                    <textarea
                                        className="form-control form-control-sm mt-2"
                                        rows="3"
                                        maxLength={1000}
                                        placeholder={reportReason == "other" ? "What's wrong? (required)" : "Anything else we should know? (optional)"}
                                        value={reportDetails}
                                        onChange={(e) => setreportDetails(e.target.value)}
                                    ></textarea>
                                    {reportNote && <div className="text-danger mt-1">{reportNote}</div>}
                                    <div className="d-flex gap-2 mt-2">
                                        <button type="submit" className="btn btn-sm btn-danger flex-grow-1" disabled={reporting}>
                                            {reporting ? "Sending..." : "Send report"}
                                        </button>
                                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setshowReport(false)}>Cancel</button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <button className="btn btn-link btn-sm text-secondary p-0" onClick={openReport}>
                                        <i className="bi bi-flag me-1"></i>Report this home
                                    </button>
                                    {reportNote && <div className="text-secondary mt-1">{reportNote}</div>}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ListingDetails
