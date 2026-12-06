import React, { useEffect, useRef, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { useFormik } from 'formik'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import LocationPicker from '../components/LocationPicker'
import { listingSchema } from '../utils/validation'
import { NIGERIAN_STATES, PROPERTY_TYPES, RENT_PERIODS, formatNaira, periodCount } from '../utils/constants'
import { shrinkImage } from '../utils/files'

const cookies = new Cookies()
const MAX_PHOTOS = 10
const MIN_PHOTOS_TO_PUBLISH = 3

// One labelled input box with its error message.
// We use it for the many simple boxes on this form so the page isn't 1000 lines long.
const TextField = ({ formik, name, label, type = "text", placeholder = "", hint = "" }) => {
    const hasError = formik.touched[name] && formik.errors[name]
    return (
        <div className="mb-3">
            <label htmlFor={name} className="ia-label">{label}</label>
            <input
                id={name}
                name={name}
                type={type}
                placeholder={placeholder}
                className={`form-control ${hasError ? "is-invalid" : ""}`}
                value={formik.values[name]}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
            />
            {hasError ? <small className="ia-error">{formik.errors[name]}</small> : (hint && <small className="text-secondary">{hint}</small>)}
        </div>
    )
}

// Used for both "New listing" (/landlord/listings/new) and "Edit" (/landlord/listings/:id/edit)
const ListingForm = () => {
    const { id } = useParams()
    const isEditing = id != undefined
    const navigate = useNavigate()
    const user = useSelector(state => state.user)
    const isApproved = user.landlordStatus == "approved"

    const [loading, setloading] = useState(isEditing)
    const [status, setstatus] = useState("draft")      // the listing's current status when editing
    const [images, setimages] = useState([])           // [{ public_id, secure_url }]
    const [uploadingCount, setuploadingCount] = useState(0)
    const [photoError, setphotoError] = useState("")
    const [publishAfterSave, setpublishAfterSave] = useState(false)
    // Which button was clicked. A ref updates instantly, before the form submits.
    const publishClicked = useRef(false)

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    const formik = useFormik({
        initialValues: {
            title: "",
            type: "",
            bedrooms: "",
            bathrooms: "",
            rentPeriod: "year",
            rent: "",
            minStay: 1,
            caution: "",
            agreement: "",
            agency: "",
            inspection: "",
            state: "Lagos",
            city: "",
            area: "",
            address: "",
            description: "",
            latitude: "",
            longitude: ""
        },
        validationSchema: listingSchema,
        onSubmit: async (values) => {
            const wantsToPublish = publishClicked.current
            if (wantsToPublish && images.length < MIN_PHOTOS_TO_PUBLISH) {
                formik.setStatus(`Add at least ${MIN_PHOTOS_TO_PUBLISH} photos before publishing`)
                return
            }

            let body = {
                title: values.title,
                type: values.type,
                bedrooms: values.bedrooms,
                bathrooms: values.bathrooms,
                rent: values.rent,
                rentPeriod: values.rentPeriod,
                minStay: values.rentPeriod == "year" ? 1 : values.minStay,
                fees: {
                    caution: values.caution,
                    agreement: values.agreement,
                    agency: values.agency,
                    inspection: values.inspection
                },
                state: values.state,
                city: values.city,
                area: values.area,
                address: values.address,
                description: values.description,
                latitude: values.latitude,
                longitude: values.longitude,
                images: images
            }

            try {
                // 1. Save the listing (new ones are saved as drafts)
                let response
                if (isEditing) {
                    response = await axios.put(`${import.meta.env.VITE_BASE_URL}/listings/${id}`, body, authHeader)
                } else {
                    response = await axios.post(`${import.meta.env.VITE_BASE_URL}/listings`, body, authHeader)
                }
                let message = response.data.message
                const listingId = response.data.data._id

                // 2. Publish it if they clicked "Publish"
                // (if publishing fails, the listing is still saved, so we go to the list and explain)
                if (wantsToPublish) {
                    try {
                        let publishResponse = await axios.post(`${import.meta.env.VITE_BASE_URL}/listings/${listingId}/publish`, {}, authHeader)
                        message = publishResponse.data.message
                    } catch (publishError) {
                        console.log(publishError);
                        message = "Saved as a draft, but not published: " + (publishError.response?.data?.message || "try again from My listings")
                    }
                }

                navigate("/landlord/listings", { state: { message: message } })
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Could not save, try again")
                window.scrollTo(0, 0)
            }
        }
    })

    // When editing, load the listing into the form
    useEffect(() => {
        if (!isEditing) return

        const loadListing = async () => {
            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/listings/mine/${id}`, authHeader)
                const listing = response.data.data
                formik.setValues({
                    title: listing.title,
                    type: listing.type,
                    bedrooms: listing.bedrooms,
                    bathrooms: listing.bathrooms,
                    rentPeriod: listing.rentPeriod || "year", // older listings are yearly
                    rent: listing.rent,
                    minStay: listing.minStay || 1,
                    caution: listing.fees.caution || "",
                    agreement: listing.fees.agreement || "",
                    agency: listing.fees.agency || "",
                    inspection: listing.fees.inspection || "",
                    state: listing.state,
                    city: listing.city,
                    area: listing.area,
                    address: listing.address,
                    description: listing.description,
                    longitude: listing.location.coordinates[0],  // longitude comes first in MongoDB
                    latitude: listing.location.coordinates[1]
                })
                setimages(listing.images)
                setstatus(listing.status)
            } catch (error) {
                console.log(error);
                formik.setStatus(error.response?.data?.message || "Could not load the listing")
            }
            setloading(false)
        }
        loadListing()
    }, [id])

    // Upload the chosen photos one by one (one at a time keeps each request small)
    const handlePhotos = async (e) => {
        const files = Array.from(e.target.files)
        e.target.value = ""
        setphotoError("")

        const spaceLeft = MAX_PHOTOS - images.length
        if (files.length > spaceLeft) {
            setphotoError(`You can add ${spaceLeft} more photo(s). Max is ${MAX_PHOTOS}.`)
            return
        }

        let newImages = images.slice() // copy of the current list
        setuploadingCount(files.length)

        for (let i = 0; i < files.length; i++) {
            const file = files[i]
            if (!file.type.startsWith("image/")) {
                setphotoError(`${file.name} is not a photo`)
                continue
            }
            try {
                const photo = await shrinkImage(file)
                let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/listings/images`, { file: photo }, authHeader)
                newImages.push(response.data.data)
                setimages(newImages.slice()) // show each photo as soon as it's ready
            } catch (error) {
                console.log(error);
                setphotoError(error.response?.data?.message || `${file.name} could not be uploaded. Use JPG or PNG.`)
            }
            setuploadingCount(files.length - i - 1)
        }
        setuploadingCount(0)
    }

    const removePhoto = (index) => {
        let newImages = []
        for (let i = 0; i < images.length; i++) {
            if (i != index) newImages.push(images[i])
        }
        setimages(newImages)
    }

    // Moves a photo to the front. The first photo is the cover renters see.
    const makeCover = (index) => {
        let newImages = [images[index]]
        for (let i = 0; i < images.length; i++) {
            if (i != index) newImages.push(images[i])
        }
        setimages(newImages)
    }

    // Serviced apartments are usually paid weekly, so switch to "per week" when that type is picked.
    // The landlord can still change it.
    const changeType = (e) => {
        formik.handleChange(e)
        if (e.target.value == "serviced-apartment" && formik.values.rentPeriod == "year") {
            formik.setFieldValue("rentPeriod", "week")
        }
    }

    const period = formik.values.rentPeriod
    const isYearly = period == "year"
    const stay = isYearly ? 1 : Number(formik.values.minStay || 1)

    // An example price for the rent box, to match the period
    let examplePrice = "1500000"
    if (period == "month") examplePrice = "150000"
    if (period == "week") examplePrice = "50000"
    if (period == "night") examplePrice = "15000"

    // What the renter pays to move in: the first payment (rent x minimum stay) plus the fees
    const total =
        Number(formik.values.rent || 0) * stay +
        Number(formik.values.caution || 0) +
        Number(formik.values.agreement || 0) +
        Number(formik.values.agency || 0) +
        Number(formik.values.inspection || 0)

    if (loading) {
        return <div className="container py-5 text-center"><div className="spinner-border text-success"></div></div>
    }

    const isLive = status == "active"

    return (
        <div className="container py-4" style={{ maxWidth: 860 }}>
            <Link to="/landlord/listings" className="text-decoration-none small">
                <i className="bi bi-arrow-left me-1"></i>Back to my listings
            </Link>
            <h1 className="h3 mt-3 mb-1">{isEditing ? "Edit listing" : "New listing"}</h1>
            <p className="text-secondary mb-4">
                {isLive ? "This listing is live. Changes show to renters as soon as you save." : "Fill in the details below. You can save a draft and come back later."}
            </p>

            {!user.emailVerified && (
                <div className="alert alert-warning">Confirm your email first. Check your inbox for the link.</div>
            )}
            {formik.status && <div className="alert alert-danger py-2">{formik.status}</div>}

            <form onSubmit={formik.handleSubmit} noValidate>

                {/* ===== THE BASICS ===== */}
                <div className="ia-form-section">
                    <h2 className="h6 ia-form-title">The basics</h2>
                    <TextField formik={formik} name="title" label="Title" placeholder="e.g. Spacious 2 bedroom flat in Lekki Phase 1" />

                    <div className="row g-2">
                        <div className="col-md-6 mb-3">
                            <label htmlFor="type" className="ia-label">Property type</label>
                            <select
                                id="type"
                                name="type"
                                className={`form-select ${formik.touched.type && formik.errors.type ? "is-invalid" : ""}`}
                                value={formik.values.type}
                                onChange={changeType}
                                onBlur={formik.handleBlur}
                            >
                                <option value="">Choose...</option>
                                {PROPERTY_TYPES.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                            {formik.touched.type && <small className="ia-error">{formik.errors.type}</small>}
                        </div>
                        <div className="col-6 col-md-3">
                            <TextField formik={formik} name="bedrooms" label="Bedrooms" type="number" placeholder="2" />
                        </div>
                        <div className="col-6 col-md-3">
                            <TextField formik={formik} name="bathrooms" label="Bathrooms" type="number" placeholder="2" />
                        </div>
                    </div>

                    <div className="mb-1">
                        <label htmlFor="description" className="ia-label">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            rows="5"
                            placeholder="Water supply, power (prepaid meter?), parking, security, nearby roads and landmarks..."
                            className={`form-control ${formik.touched.description && formik.errors.description ? "is-invalid" : ""}`}
                            value={formik.values.description}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                        ></textarea>
                        {formik.touched.description && <small className="ia-error">{formik.errors.description}</small>}
                    </div>
                </div>

                {/* ===== PRICE ===== */}
                <div className="ia-form-section">
                    <h2 className="h6 ia-form-title">Price (₦)</h2>
                    <div className="row g-2">
                        <div className="col-md-4 mb-3">
                            <label htmlFor="rentPeriod" className="ia-label">Rent is paid</label>
                            <select
                                id="rentPeriod"
                                name="rentPeriod"
                                className="form-select"
                                value={formik.values.rentPeriod}
                                onChange={formik.handleChange}
                            >
                                {RENT_PERIODS.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                            {formik.touched.rentPeriod && <small className="ia-error">{formik.errors.rentPeriod}</small>}
                        </div>
                        <div className="col-md-4">
                            <TextField
                                formik={formik}
                                name="rent"
                                label={`Rent per ${period}`}
                                type="number"
                                placeholder={examplePrice}
                            />
                        </div>
                        {!isYearly && (
                            <div className="col-md-4">
                                <TextField
                                    formik={formik}
                                    name="minStay"
                                    label={`Minimum stay (${period}s)`}
                                    type="number"
                                    placeholder="1"
                                    hint={`The fewest ${period}s a renter can book`}
                                />
                            </div>
                        )}
                    </div>

                    <p className="small text-secondary mb-2">Other fees the renter pays at the start. Leave empty if there's none.</p>
                    <div className="row g-2">
                        <div className="col-6 col-md-3"><TextField formik={formik} name="caution" label="Caution" type="number" placeholder="0" /></div>
                        <div className="col-6 col-md-3"><TextField formik={formik} name="agreement" label="Agreement" type="number" placeholder="0" /></div>
                        <div className="col-6 col-md-3"><TextField formik={formik} name="agency" label="Agency" type="number" placeholder="0" /></div>
                        <div className="col-6 col-md-3"><TextField formik={formik} name="inspection" label="Inspection" type="number" placeholder="0" /></div>
                    </div>

                    <div className="ia-total">
                        <span>
                            Total to move in
                            <span className="d-block small text-secondary fw-normal">
                                Rent for {periodCount(stay, period)} plus the fees above
                            </span>
                        </span>
                        <strong>{formatNaira(total)}</strong>
                    </div>
                </div>

                {/* ===== LOCATION ===== */}
                <div className="ia-form-section">
                    <h2 className="h6 ia-form-title">Location</h2>
                    <div className="row g-2">
                        <div className="col-md-4 mb-3">
                            <label htmlFor="state" className="ia-label">State</label>
                            <select id="state" name="state" className="form-select" value={formik.values.state} onChange={formik.handleChange}>
                                {NIGERIAN_STATES.map((state) => (
                                    <option key={state} value={state}>{state}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-4"><TextField formik={formik} name="city" label="City or LGA" placeholder="e.g. Eti-Osa" /></div>
                        <div className="col-md-4"><TextField formik={formik} name="area" label="Area" placeholder="e.g. Lekki Phase 1" /></div>
                    </div>
                    <TextField
                        formik={formik}
                        name="address"
                        label="Full address"
                        placeholder="e.g. 12 Admiralty Way"
                        hint="Private. Only shown to renters after they message you."
                    />

                    <label className="ia-label">Pin on the map</label>
                    <LocationPicker
                        latitude={formik.values.latitude}
                        longitude={formik.values.longitude}
                        onChange={(lat, lng) => {
                            formik.setFieldValue("latitude", lat)
                            formik.setFieldValue("longitude", lng)
                        }}
                    />
                    {formik.submitCount > 0 && formik.errors.latitude && <small className="ia-error d-block">{formik.errors.latitude}</small>}
                </div>

                {/* ===== PHOTOS ===== */}
                <div className="ia-form-section">
                    <h2 className="h6 ia-form-title">Photos <span className="text-secondary fw-normal">({images.length}/{MAX_PHOTOS})</span></h2>
                    <p className="small text-secondary">
                        Add at least {MIN_PHOTOS_TO_PUBLISH} clear photos: front of the building, living room, bedroom, kitchen and toilet.
                        The first photo is the cover.
                    </p>

                    <div className="ia-photo-grid">
                        {images.map((image, index) => (
                            <div key={image.public_id} className="ia-photo">
                                <img src={smallPhoto(image.secure_url, PHOTO_SIZE.thumb)} alt={`Photo ${index + 1}`} />
                                {index == 0 && <span className="ia-cover-tag">Cover</span>}
                                <div className="ia-photo-actions">
                                    {index != 0 && (
                                        <button type="button" className="btn btn-sm btn-light" onClick={() => makeCover(index)} title="Make cover">
                                            <i className="bi bi-star"></i>
                                        </button>
                                    )}
                                    <button type="button" className="btn btn-sm btn-light" onClick={() => removePhoto(index)} title="Remove">
                                        <i className="bi bi-trash"></i>
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* ADD PHOTOS TILE */}
                        {images.length < MAX_PHOTOS && (
                            <label className={`ia-photo ia-photo-add ${uploadingCount > 0 ? "disabled" : ""}`}>
                                {uploadingCount > 0 ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm mb-1"></span>
                                        <span className="small">Uploading {uploadingCount}...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-camera fs-3"></i>
                                        <span className="small">Add photos</span>
                                    </>
                                )}
                                <input type="file" accept="image/*" multiple className="d-none" disabled={uploadingCount > 0} onChange={handlePhotos} />
                            </label>
                        )}
                    </div>
                    {photoError && <small className="ia-error d-block mt-2">{photoError}</small>}
                </div>

                {/* ===== BUTTONS ===== */}
                {!isApproved && !isLive && (
                    <div className="alert alert-light border small">
                        <i className="bi bi-info-circle me-1"></i>
                        You can save drafts now. Publishing unlocks once our team verifies your documents.{" "}
                        {user.landlordStatus != "pending" && <Link to="/landlord/verification">Get verified</Link>}
                    </div>
                )}

                <div className="d-flex flex-column flex-md-row gap-2 mb-5">
                    {isLive ? (
                        <button type="submit" className="btn btn-primary flex-grow-1" disabled={formik.isSubmitting || uploadingCount > 0} onClick={() => { publishClicked.current = false; setpublishAfterSave(false) }}>
                            {formik.isSubmitting ? "Saving..." : "Save changes"}
                        </button>
                    ) : (
                        <>
                            <button type="submit" className="btn btn-outline-primary flex-grow-1" disabled={formik.isSubmitting || uploadingCount > 0} onClick={() => { publishClicked.current = false; setpublishAfterSave(false) }}>
                                {formik.isSubmitting && !publishAfterSave ? "Saving..." : "Save draft"}
                            </button>
                            <button type="submit" className="btn btn-primary flex-grow-1" disabled={!isApproved || formik.isSubmitting || uploadingCount > 0} onClick={() => { publishClicked.current = true; setpublishAfterSave(true) }}>
                                {formik.isSubmitting && publishAfterSave ? "Publishing..." : "Publish"}
                            </button>
                        </>
                    )}
                </div>
            </form>
        </div>
    )
}

export default ListingForm
