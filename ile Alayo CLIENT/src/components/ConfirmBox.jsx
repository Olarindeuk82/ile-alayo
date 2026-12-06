import { useEffect } from "react"
import { PHOTO_SIZE, smallPhoto } from "../utils/images"

// A pop-up that asks "Are you sure?" before something big happens, like deleting a listing.
// It shows the home's photo and title so the landlord can see exactly which one it is.
//
// listing:     the home this is about (for the photo and title)
// icon:        a Bootstrap icon name, e.g. "bi-trash"
// danger:      true makes the icon and main button red
// onConfirm:   runs when the main button is clicked
// onCancel:    runs when "Keep it" is clicked, the dark background is clicked, or Esc is pressed
const ConfirmBox = ({ listing, icon, title, message, confirmText, cancelText, danger, onConfirm, onCancel }) => {

  // Close with the Esc key
  useEffect(() => {
    const pressKey = (e) => {
      if (e.key == "Escape") onCancel()
    }
    window.addEventListener("keydown", pressKey)
    return () => window.removeEventListener("keydown", pressKey)
  }, [onCancel])

  let photo = ""
  if (listing && listing.images && listing.images.length > 0) {
    photo = smallPhoto(listing.images[0].secure_url, PHOTO_SIZE.thumb)
  }

  return (
    <div className="ia-confirm-backdrop" onClick={onCancel}>
      {/* Clicks inside the box shouldn't close it */}
      <div className="ia-confirm-box" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()}>
        <span className={danger ? "ia-confirm-icon danger" : "ia-confirm-icon"}>
          <i className={`bi ${icon}`}></i>
        </span>

        <h2 id="confirm-title" className="h5 mt-3 mb-2">{title}</h2>

        {listing && (
          <div className="ia-confirm-listing">
            {photo ? <img src={photo} alt="" /> : <span className="ia-confirm-nophoto"><i className="bi bi-house"></i></span>}
            <span className="fw-semibold">{listing.title}</span>
          </div>
        )}

        <p className="text-secondary mb-4">{message}</p>

        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-secondary flex-grow-1" onClick={onCancel} autoFocus>
            {cancelText}
          </button>
          <button type="button" className={danger ? "btn btn-danger flex-grow-1" : "btn btn-primary flex-grow-1"} onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmBox
