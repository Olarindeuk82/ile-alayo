import { useState } from "react"
import { formatNaira, perPeriod } from "../utils/constants"

// "Share this home" buttons: WhatsApp, Copy link, and on phones the phone's own share menu.
// In Nigeria homes spread through WhatsApp groups, so WhatsApp comes first.
const ShareButtons = ({ listing }) => {
  const [copied, setcopied] = useState(false)

  // The address of this page, like https://ile-alayo.vercel.app/listings/6750ab...
  const link = window.location.origin + "/listings/" + listing._id

  // The message that goes with the link
  const text = `${listing.title} — ${formatNaira(listing.rent)}${perPeriod(listing.rentPeriod)} in ${listing.area}, ${listing.state}. See it on Ilé Aláyọ̀:`

  // WhatsApp opens with the message and link already typed in
  const whatsappLink = "https://wa.me/?text=" + encodeURIComponent(text + " " + link)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
    } catch (error) {
      // Older browsers: copy using a hidden text box instead
      const box = document.createElement("textarea")
      box.value = link
      document.body.appendChild(box)
      box.select()
      document.execCommand("copy")
      document.body.removeChild(box)
    }
    setcopied(true)
    setTimeout(() => setcopied(false), 2500) // the "Copied" message goes away after 2.5 seconds
  }

  // Phones (and some browsers) have their own share menu, with every app on the phone
  const canUsePhoneShare = typeof navigator.share == "function"
  const phoneShare = async () => {
    try {
      await navigator.share({ title: listing.title, text: text, url: link })
    } catch (error) {
      // The person closed the share menu without sharing. Nothing to do.
    }
  }

  return (
    <div className="ia-share mt-3">
      <div className="small fw-semibold mb-2">Share this home</div>
      <div className="d-flex gap-2">
        <a href={whatsappLink} target="_blank" rel="noreferrer" className="btn btn-sm ia-btn-whatsapp flex-grow-1">
          <i className="bi bi-whatsapp me-1"></i>WhatsApp
        </a>
        <button type="button" className="btn btn-sm btn-outline-secondary flex-grow-1" onClick={copyLink}>
          <i className={copied ? "bi bi-check2 me-1" : "bi bi-link-45deg me-1"}></i>
          {copied ? "Copied" : "Copy link"}
        </button>
        {canUsePhoneShare && (
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={phoneShare} title="More ways to share" aria-label="More ways to share">
            <i className="bi bi-share"></i>
          </button>
        )}
      </div>
    </div>
  )
}

export default ShareButtons
