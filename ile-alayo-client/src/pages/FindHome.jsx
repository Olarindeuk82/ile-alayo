import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MapContainer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { MarkerClusterGroup } from 'leaflet.markercluster'
import MapTiles from '../components/MapTiles'
import ListingCard from '../components/ListingCard'
import { NIGERIAN_STATES, PROPERTY_TYPES, RENT_PERIODS, formatNaira, perPeriod, shortNaira, shortPeriod } from '../utils/constants'
import { useFavourites } from '../utils/useFavourites'

// Green price tag used as a map pin, e.g. "₦1.5m" (yearly) or "₦50k/wk" (weekly)
const priceTag = (rent, period) => {
    return L.divIcon({
        className: "ia-price-pin",
        html: `<span>${shortNaira(rent)}${shortPeriod(period)}</span>`,
        iconSize: null // let the CSS decide the size
    })
}

// The small card that opens when a price tag is clicked.
// We build it with plain HTML elements because it lives inside Leaflet, not React.
// (textContent is used for the landlord's text, so it's always shown as plain text.)
const makePopup = (listing, navigate) => {
    const box = document.createElement("div")
    box.className = "ia-popup"

    if (listing.images.length > 0) {
        const photo = document.createElement("img")
        photo.src = smallPhoto(listing.images[0].secure_url, PHOTO_SIZE.popup)
        box.appendChild(photo)
    }

    const price = document.createElement("div")
    price.className = "ia-price"
    price.textContent = formatNaira(listing.rent) + " " + perPeriod(listing.rentPeriod)
    box.appendChild(price)

    const title = document.createElement("div")
    title.className = "fw-semibold"
    title.textContent = listing.title
    box.appendChild(title)

    const place = document.createElement("div")
    place.className = "small text-secondary"
    place.textContent = listing.area + ", " + listing.state
    box.appendChild(place)

    const button = document.createElement("button")
    button.className = "btn btn-sm btn-primary w-100 mt-2"
    button.textContent = "View home"
    button.onclick = () => navigate(`/listings/${listing._id}`)
    box.appendChild(button)

    return box
}

// Green circle with a number, for a group of homes close together
const clusterIcon = (cluster) => {
    const count = cluster.getChildCount()
    return L.divIcon({
        className: "ia-cluster",
        html: `<span>${count}</span>`,
        iconSize: [44, 44]
    })
}

// Puts every home on the map as a price tag. Homes close together are grouped
// into one numbered circle, which splits up as you zoom in.
const ClusteredPins = ({ listings, navigate }) => {
    const map = useMap()

    useEffect(() => {
        const group = new MarkerClusterGroup({
            iconCreateFunction: clusterIcon,
            showCoverageOnHover: false,
            maxClusterRadius: 60
        })

        let points = []
        for (let i = 0; i < listings.length; i++) {
            const listing = listings[i]
            const coordinates = listing.approxLocation.coordinates // [longitude, latitude]
            const point = [coordinates[1], coordinates[0]]
            points.push(point)

            const marker = L.marker(point, { icon: priceTag(listing.rent, listing.rentPeriod) })
            marker.bindPopup(makePopup(listing, navigate))
            group.addLayer(marker)
        }
        map.addLayer(group)

        // Move the map so every home fits on screen
        if (points.length == 1) {
            map.setView(points[0], 14)
        } else if (points.length > 1) {
            map.fitBounds(points, { padding: [40, 40] })
        }

        // When the results change, remove the old pins before adding new ones
        return () => {
            map.removeLayer(group)
        }
    }, [listings])

    return null
}

const FindHome = () => {
    const navigate = useNavigate()
    const { isSaved, toggleSave } = useFavourites()
    // The filters live in the address (e.g. /listings?state=Lagos&type=flat),
    // so the home page search works and people can share or bookmark a search.
    const [searchParams, setSearchParams] = useSearchParams()
    const view = searchParams.get("view") || "list"   // "list" or "map"
    const page = Number(searchParams.get("page")) || 1

    // The filter boxes. They only apply when "Search" is clicked.
    const [filters, setfilters] = useState({
        state: searchParams.get("state") || "",
        type: searchParams.get("type") || "",
        minPrice: searchParams.get("minPrice") || "",
        maxPrice: searchParams.get("maxPrice") || "",
        per: searchParams.get("per") || "year",
        bedrooms: searchParams.get("bedrooms") || "",
        q: searchParams.get("q") || "",
        sort: searchParams.get("sort") || "newest"
    })
    const [showFilters, setshowFilters] = useState(false) // on phones the filters fold away

    const [listings, setlistings] = useState([])
    const [total, settotal] = useState(0)
    const [pages, setpages] = useState(1)
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")

    // Load homes every time the address changes
    useEffect(() => {
        const loadListings = async () => {
            setloading(true)
            seterror("")

            // Copy the filters from the address. The map shows up to 100 pins at once.
            let query = new URLSearchParams(searchParams)
            query.delete("view")
            if (view == "map") {
                query.set("limit", 100)
                query.delete("page")
            }

            try {
                let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/listings?${query.toString()}`)
                setlistings(response.data.data.listings)
                settotal(response.data.data.total)
                setpages(response.data.data.pages)
            } catch (error) {
                console.log(error);
                seterror(error.response?.data?.message || "Could not load homes, try again")
            }
            setloading(false)
        }
        loadListings()
    }, [searchParams])

    // Keep the boxes in step when the address changes (e.g. the Back button)
    useEffect(() => {
        setfilters({
            state: searchParams.get("state") || "",
            type: searchParams.get("type") || "",
            minPrice: searchParams.get("minPrice") || "",
            maxPrice: searchParams.get("maxPrice") || "",
            per: searchParams.get("per") || "year",
            bedrooms: searchParams.get("bedrooms") || "",
            q: searchParams.get("q") || "",
            sort: searchParams.get("sort") || "newest"
        })
    }, [searchParams])

    // Updates the box that was typed in. Every box has a "name" that matches a key in filters.
    const changeFilter = (e) => {
        let newFilters = { ...filters }        // copy the current filters
        newFilters[e.target.name] = e.target.value
        // Serviced apartments are usually priced per week, so the price boxes switch to "per week"
        if (e.target.name == "type" && e.target.value == "serviced-apartment" && newFilters.per == "year") {
            newFilters.per = "week"
        }
        setfilters(newFilters)
    }

    // Puts the filters into the address. Empty boxes are left out.
    const applyFilters = (e) => {
        if (e) e.preventDefault()
        let newParams = {}
        if (filters.state) newParams.state = filters.state
        if (filters.type) newParams.type = filters.type
        if (filters.minPrice) newParams.minPrice = filters.minPrice
        if (filters.maxPrice) newParams.maxPrice = filters.maxPrice
        // Only add "per" when a price was typed and it isn't the usual "per year"
        if ((filters.minPrice || filters.maxPrice) && filters.per != "year") newParams.per = filters.per
        if (filters.bedrooms) newParams.bedrooms = filters.bedrooms
        if (filters.q) newParams.q = filters.q
        if (filters.sort && filters.sort != "newest") newParams.sort = filters.sort
        if (view == "map") newParams.view = "map"
        setSearchParams(newParams)
        setshowFilters(false)
    }

    const clearFilters = () => {
        setSearchParams(view == "map" ? { view: "map" } : {})
    }

    // Changes one thing in the address and keeps the rest
    const updateParam = (name, value) => {
        let newParams = new URLSearchParams(searchParams)
        if (value) {
            newParams.set(name, value)
        } else {
            newParams.delete(name)
        }
        if (name != "page") newParams.delete("page") // new view or sort starts from page 1
        setSearchParams(newParams)
        window.scrollTo(0, 0)
    }

    // How many filters are switched on (shown on the phone "Filters" button)
    let activeFilters = 0
    if (searchParams.get("state")) activeFilters = activeFilters + 1
    if (searchParams.get("type")) activeFilters = activeFilters + 1
    if (searchParams.get("minPrice") || searchParams.get("maxPrice")) activeFilters = activeFilters + 1
    if (searchParams.get("bedrooms")) activeFilters = activeFilters + 1
    if (searchParams.get("q")) activeFilters = activeFilters + 1

    return (
        <div className="container py-4">
            {/* ===== TOP: title, list/map switch ===== */}
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                    {/* BACK TO HOME: the logo also goes home, but not everyone knows that */}
                    <Link to="/" className="ia-back-link">
                        <i className="bi bi-arrow-left me-1"></i>Back to home
                    </Link>
                    <h1 className="h3 mb-0">Find a home</h1>
                    <div className="small text-secondary">
                        {loading ? "Searching..." : `${total} home${total == 1 ? "" : "s"} found`}
                    </div>
                </div>

                <div className="d-flex gap-2">
                    <button className="btn btn-outline-secondary d-lg-none" onClick={() => setshowFilters(!showFilters)}>
                        <i className="bi bi-sliders me-1"></i>Filters{activeFilters > 0 ? ` (${activeFilters})` : ""}
                    </button>
                    <div className="btn-group ia-view-switch">
                        <button className={`btn ${view == "list" ? "btn-primary" : "btn-outline-primary"}`} onClick={() => updateParam("view", "")}>
                            <i className="bi bi-grid me-1"></i>List
                        </button>
                        <button className={`btn ${view == "map" ? "btn-primary" : "btn-outline-primary"}`} onClick={() => updateParam("view", "map")}>
                            <i className="bi bi-map me-1"></i>Map
                        </button>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* ===== FILTERS (left side on computers, fold-away on phones) ===== */}
                <div className={`col-lg-3 ${showFilters ? "" : "d-none d-lg-block"}`}>
                    <form className="ia-filters" onSubmit={applyFilters}>
                        <div className="mb-3">
                            <label className="ia-label">Area or keyword</label>
                            <input name="q" className="form-control" placeholder="e.g. Lekki, Yaba, Wuse" value={filters.q} onChange={changeFilter} />
                        </div>

                        <div className="mb-3">
                            <label className="ia-label">State</label>
                            <select name="state" className="form-select" value={filters.state} onChange={changeFilter}>
                                <option value="">All states</option>
                                {NIGERIAN_STATES.map((state) => (
                                    <option key={state} value={state}>{state}</option>
                                ))}
                            </select>
                        </div>

                        <div className="mb-3">
                            <label className="ia-label">Type</label>
                            <select name="type" className="form-select" value={filters.type} onChange={changeFilter}>
                                <option value="">Any type</option>
                                {PROPERTY_TYPES.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <label className="ia-label mb-0">Rent (₦)</label>
                            <select name="per" className="form-select form-select-sm w-auto" value={filters.per} onChange={changeFilter} aria-label="Rent period">
                                {RENT_PERIODS.map((item) => (
                                    <option key={item.value} value={item.value}>{item.label.toLowerCase()}</option>
                                ))}
                            </select>
                        </div>
                        <div className="row g-2 mb-3">
                            <div className="col-6">
                                <input name="minPrice" type="number" className="form-control" placeholder="Min" value={filters.minPrice} onChange={changeFilter} />
                            </div>
                            <div className="col-6">
                                <input name="maxPrice" type="number" className="form-control" placeholder="Max" value={filters.maxPrice} onChange={changeFilter} />
                            </div>
                        </div>

                        <div className="mb-3">
                            <label className="ia-label">Bedrooms</label>
                            <select name="bedrooms" className="form-select" value={filters.bedrooms} onChange={changeFilter}>
                                <option value="">Any</option>
                                <option value="1">1+</option>
                                <option value="2">2+</option>
                                <option value="3">3+</option>
                                <option value="4">4+</option>
                            </select>
                        </div>

                        <div className="mb-3">
                            <label className="ia-label">Sort by</label>
                            <select name="sort" className="form-select" value={filters.sort} onChange={changeFilter}>
                                <option value="newest">Newest first</option>
                                <option value="price_low">Price: low to high</option>
                                <option value="price_high">Price: high to low</option>
                            </select>
                        </div>

                        <button type="submit" className="btn btn-primary w-100">
                            <i className="bi bi-search me-1"></i>Search
                        </button>
                        {activeFilters > 0 && (
                            <button type="button" className="btn btn-link w-100 mt-1" onClick={clearFilters}>Clear filters</button>
                        )}
                    </form>
                </div>

                {/* ===== RESULTS ===== */}
                <div className="col-lg-9">
                    {error && <div className="alert alert-danger">{error}</div>}

                    {/* LIST VIEW */}
                    {view == "list" && (
                        <>
                            {loading && (
                                <div className="text-center py-5"><div className="spinner-border text-success"></div></div>
                            )}

                            {!loading && listings.length == 0 && !error && (
                                <div className="border rounded-3 p-5 text-center">
                                    <span className="ia-step-icon mb-3"><i className="bi bi-search"></i></span>
                                    <h2 className="h5">No homes match your search</h2>
                                    <p className="text-secondary">Try another area, a higher budget, or fewer filters.</p>
                                    {activeFilters > 0 && <button className="btn btn-outline-primary" onClick={clearFilters}>Clear filters</button>}
                                </div>
                            )}

                            {!loading && listings.length > 0 && (
                                <div className="row g-3">
                                    {listings.map((listing) => (
                                        <div key={listing._id} className="col-sm-6 col-xl-4">
                                            <ListingCard
                                                listing={listing}
                                                saved={isSaved(listing._id)}
                                                onToggleSave={async (id) => {
                                                    const problem = await toggleSave(id)
                                                    if (problem) seterror(problem)
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* PAGES */}
                            {!loading && pages > 1 && (
                                <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
                                    <button className="btn btn-outline-secondary" disabled={page <= 1} onClick={() => updateParam("page", page - 1)}>
                                        <i className="bi bi-chevron-left"></i> Previous
                                    </button>
                                    <span className="small text-secondary">Page {page} of {pages}</span>
                                    <button className="btn btn-outline-secondary" disabled={page >= pages} onClick={() => updateParam("page", page + 1)}>
                                        Next <i className="bi bi-chevron-right"></i>
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    {/* MAP VIEW */}
                    {view == "map" && (
                        <>
                            <MapContainer center={[6.5244, 3.3792]} zoom={11} className="ia-results-map">
                                <MapTiles />
                                <ClusteredPins listings={listings} navigate={navigate} />
                            </MapContainer>
                            <small className="text-secondary d-block mt-2">
                                Pins show the general area. The exact address is shared once you message the landlord.
                                {total > listings.length && ` Showing ${listings.length} of ${total}. Use filters to narrow it down.`}
                            </small>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default FindHome
