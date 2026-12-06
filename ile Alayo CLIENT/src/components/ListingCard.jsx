import React from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import { Link } from 'react-router-dom'
import { formatNaira, perPeriod, periodCount, typeLabel } from '../utils/constants'

// One home in the search results. Clicking anywhere opens the details page.
// saved / onToggleSave are optional: pass them to show the heart button.
const ListingCard = ({ listing, saved, onToggleSave }) => {
    const cover = listing.images.length > 0 ? smallPhoto(listing.images[0].secure_url, PHOTO_SIZE.card) : ""

    return (
        <Link to={`/listings/${listing._id}`} className="ia-card">
            {/* PHOTO */}
            <div className="ia-card-photo">
                {cover ? <img src={cover} alt={listing.title} loading="lazy" /> : <i className="bi bi-image fs-1 text-secondary"></i>}
                <span className="ia-card-type">{typeLabel(listing.type)}</span>
                {listing.landlord && listing.landlord.verified && (
                    <span className="ia-card-verified" title="Verified landlord">
                        <i className="bi bi-patch-check-fill me-1"></i>Verified
                    </span>
                )}
                {onToggleSave && (
                    <button
                        type="button"
                        className={`ia-heart ${saved ? "saved" : ""}`}
                        aria-label={saved ? "Remove from saved" : "Save this home"}
                        onClick={(e) => {
                            // The card is a link: stop the click from opening the home
                            e.preventDefault()
                            e.stopPropagation()
                            onToggleSave(listing._id)
                        }}
                    >
                        <i className={`bi ${saved ? "bi-heart-fill" : "bi-heart"}`}></i>
                    </button>
                )}
            </div>

            {/* DETAILS */}
            <div className="ia-card-body">
                <div className="ia-price">
                    {formatNaira(listing.rent)}<span className="small text-secondary fw-normal"> {perPeriod(listing.rentPeriod)}</span>
                </div>
                <div className="ia-card-title">{listing.title}</div>
                <div className="small text-secondary">
                    <i className="bi bi-geo-alt me-1"></i>{listing.area}, {listing.state}
                </div>
                <div className="ia-card-facts">
                    <span><i className="bi bi-door-closed me-1"></i>{listing.bedrooms} bed</span>
                    <span><i className="bi bi-droplet me-1"></i>{listing.bathrooms} bath</span>
                </div>
                {listing.minStay > 1 && (
                    <div className="small text-secondary mt-1">Minimum stay: {periodCount(listing.minStay, listing.rentPeriod)}</div>
                )}
                {listing.totalUpfront > listing.rent && (
                    <div className="small text-secondary mt-1">Total to move in: {formatNaira(listing.totalUpfront)}</div>
                )}
            </div>
        </Link>
    )
}

export default ListingCard
