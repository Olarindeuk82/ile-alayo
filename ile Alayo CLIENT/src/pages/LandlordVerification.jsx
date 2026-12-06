import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import { setUser } from '../redux/appSlice'
import { readAsBase64, shrinkImage } from '../utils/files'

const cookies = new Cookies()

// The two documents a landlord must upload
const DOCUMENTS = [
    {
        kind: "id",
        title: "Photo ID",
        icon: "bi-person-vcard",
        examples: "NIN slip, driver's licence, international passport or voter's card"
    },
    {
        kind: "ownership",
        title: "Proof of ownership or authority to let",
        icon: "bi-house-check",
        examples: "C of O, deed of assignment, recent tenement rate or utility bill (in your name), or a signed letter from the owner if you're an agent"
    }
]

const LandlordVerification = () => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const user = useSelector(state => state.user)

    const [loading, setloading] = useState(true)
    const [docs, setdocs] = useState([])            // documents already uploaded
    const [uploadingKind, setuploadingKind] = useState("")  // "id" or "ownership" while uploading
    const [submitting, setsubmitting] = useState(false)
    const [error, seterror] = useState("")
    const [success, setsuccess] = useState("")

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    // Load what they've uploaded so far
    useEffect(() => {
        const loadVerification = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/landlord/verification`, authHeader)
                setdocs(response.data.data.docs)
            } catch (error) {
                console.log(error);
                seterror(error.response?.data?.message || "Could not load your documents")
            }
            setloading(false)
        }
        loadVerification()
    }, [])

    // Finds the uploaded document of one kind, or null
    const findDoc = (kind) => {
        for (let i = 0; i < docs.length; i++) {
            if (docs[i].kind == kind) return docs[i]
        }
        return null
    }

    const handleFile = async (kind, e) => {
        const file = e.target.files[0]
        e.target.value = "" // lets them choose the same file again if it fails
        if (!file) return

        seterror("")
        setsuccess("")

        const isImage = file.type.startsWith("image/")
        const isPdf = file.type == "application/pdf"

        if (!isImage && !isPdf) {
            seterror("Upload a photo (JPG or PNG) or a PDF")
            return
        }
        if (isPdf && file.size > 3 * 1024 * 1024) {
            seterror("PDF must be under 3MB. Try taking a photo of the document instead.")
            return
        }
        if (isImage && file.size > 20 * 1024 * 1024) {
            seterror("That image is too big. Use one under 20MB.")
            return
        }

        setuploadingKind(kind)
        try {
            // Photos get shrunk first, PDFs are sent as they are
            let fileData
            if (isImage) {
                fileData = await shrinkImage(file)
            } else {
                fileData = await readAsBase64(file)
            }

            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/landlord/verification/document`, {
                kind: kind,
                file: fileData
            }, authHeader)

            // Replace the old document of this kind in our list
            let newDocs = []
            for (let i = 0; i < docs.length; i++) {
                if (docs[i].kind != kind) newDocs.push(docs[i])
            }
            newDocs.push(response.data.data)
            setdocs(newDocs)
            setsuccess(response.data.message)
        } catch (error) {
            console.log(error);
            if (error.message == "Could not read this image") {
                // iPhone HEIC photos can't be read by most browsers
                seterror("We couldn't read that photo. Save it as JPG or take a screenshot, then try again.")
            } else {
                seterror(error.response?.data?.message || "Upload failed, try again")
            }
        }
        setuploadingKind("")
    }

    const submitForReview = async () => {
        seterror("")
        setsuccess("")
        setsubmitting(true)
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/landlord/verification/submit`, {}, authHeader)
            dispatch(setUser(response.data.data))
            navigate("/landlord")
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not submit, try again")
        }
        setsubmitting(false)
    }

    const bothUploaded = findDoc("id") && findDoc("ownership")
    const isLocked = user.landlordStatus == "pending" || user.landlordStatus == "approved"

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-success"></div>
            </div>
        )
    }

    return (
        <div className="container py-4" style={{ maxWidth: 760 }}>
            <Link to="/landlord" className="text-decoration-none small">
                <i className="bi bi-arrow-left me-1"></i>Back to dashboard
            </Link>

            <h1 className="h3 mt-3 mb-1">Get verified</h1>
            <p className="text-secondary mb-4">
                Renters trust verified landlords. Upload two documents and our team will review them,
                usually within 1-2 working days. Your documents are private: only our admin team can see them.
            </p>

            {/* STATUS MESSAGES */}
            {user.landlordStatus == "pending" && (
                <div className="alert alert-info"><i className="bi bi-hourglass-split me-2"></i>Your documents are with our team. We'll email you once they're reviewed.</div>
            )}
            {user.landlordStatus == "approved" && (
                <div className="alert alert-success"><i className="bi bi-patch-check-fill me-2"></i>You're verified.</div>
            )}
            {user.landlordStatus == "rejected" && (
                <div className="alert alert-danger">
                    <div className="fw-semibold"><i className="bi bi-x-octagon me-2"></i>Your last submission was not approved</div>
                    {user.rejectionReason && <div className="small mt-1">Reason: {user.rejectionReason}</div>}
                    <div className="small mt-1">Upload the corrected document(s) below and submit again.</div>
                </div>
            )}
            {!user.emailVerified && !isLocked && (
                <div className="alert alert-warning small">
                    <i className="bi bi-envelope-exclamation me-2"></i>
                    You can upload now, but you'll need to confirm your email before you can submit.
                </div>
            )}

            {error && <div className="alert alert-danger py-2">{error}</div>}
            {success && <div className="alert alert-success py-2">{success}</div>}

            {/* THE TWO UPLOAD CARDS */}
            {DOCUMENTS.map((item) => {
                const uploaded = findDoc(item.kind)
                const isUploading = uploadingKind == item.kind

                return (
                    <div key={item.kind} className="ia-doc-card mb-3">
                        <span className="ia-step-icon"><i className={`bi ${item.icon}`}></i></span>

                        <div className="flex-grow-1">
                            <div className="fw-semibold">{item.title}</div>
                            <div className="small text-secondary">{item.examples}</div>

                            {uploaded ? (
                                <div className="small mt-2 ia-doc-done">
                                    <i className="bi bi-check-circle-fill me-1"></i>
                                    Uploaded ({uploaded.format == "pdf" ? "PDF" : "photo"}) on {new Date(uploaded.uploadedAt).toLocaleDateString("en-NG")}
                                </div>
                            ) : (
                                <div className="small mt-2 text-secondary">Not uploaded yet</div>
                            )}
                        </div>

                        {!isLocked && (
                            <label className={`btn btn-sm ${uploaded ? "btn-outline-secondary" : "btn-primary"} mb-0 ${uploadingKind ? "disabled" : ""}`}>
                                {isUploading ? (
                                    <><span className="spinner-border spinner-border-sm me-2"></span>Uploading...</>
                                ) : (
                                    uploaded ? "Replace" : "Upload"
                                )}
                                {/* The real file input is hidden; the label acts as the button */}
                                <input
                                    type="file"
                                    accept="image/*,application/pdf"
                                    className="d-none"
                                    disabled={uploadingKind != ""}
                                    onChange={(e) => handleFile(item.kind, e)}
                                />
                            </label>
                        )}
                    </div>
                )
            })}

            <p className="small text-secondary">
                Tip: take the photo in good light, with all four corners showing and the text sharp.
                Photos and PDFs (under 3MB) are accepted.
            </p>

            {/* SUBMIT */}
            {!isLocked && (
                <button
                    className="btn btn-primary w-100 mt-2"
                    disabled={!bothUploaded || !user.emailVerified || submitting || uploadingKind != ""}
                    onClick={submitForReview}
                >
                    {submitting ? "Submitting..." : "Submit for review"}
                </button>
            )}
        </div>
    )
}

export default LandlordVerification
