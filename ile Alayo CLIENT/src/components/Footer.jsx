import { Link } from "react-router-dom"

// The developer's details. Fill in any that are empty and they will show in the footer.
const DEVELOPER = {
  name: "Trusted Dev",
  email: "olarinde.uk@gmail.com",
  phone: "07045138440",
  //website: ""
}

const Footer = () => {
  const year = new Date().getFullYear()

  return (
    <footer className="ia-footer pt-5 pb-4 mt-5">
      <div className="container">
        <div className="row g-4">

          {/* ABOUT */}
          <div className="col-lg-4">
            {/* White logo, because the footer is green */}
            <img src="/brand/ile-alayo-logo-white-h96.png" alt="Ilé Aláyọ̀" style={{ height: 40 }} className="mb-3" />
            <p className="small mb-2">
              Ilé Aláyọ̀ means "a home of joy". We help renters in Nigeria find real apartments
              from verified landlords, with every fee shown before you visit.
            </p>
            <p className="small mb-0">
              <i className="bi bi-shield-check me-1"></i>
              Never pay any money before you've inspected the home.
            </p>
          </div>

          {/* RENTERS */}
          <div className="col-6 col-md-4 col-lg-2">
            <div className="ia-footer-title">For renters</div>
            <ul className="ia-footer-links">
              <li><Link to="/listings">Find a home</Link></li>
              <li><Link to="/favourites">Saved homes</Link></li>
              <li><Link to="/messages">Messages</Link></li>
            </ul>
          </div>

          {/* LANDLORDS */}
          <div className="col-6 col-md-4 col-lg-2">
            <div className="ia-footer-title">For landlords</div>
            <ul className="ia-footer-links">
              <li><Link to="/register?role=landlord">List a home</Link></li>
              <li><Link to="/landlord/verification">Get verified</Link></li>
              <li><Link to="/landlord/listings">My listings</Link></li>
            </ul>
          </div>

          {/* HELP */}
          <div className="col-6 col-md-4 col-lg-2">
            <div className="ia-footer-title">Help</div>
            <ul className="ia-footer-links">
              <li><Link to="/#about">About us</Link></li>
              <li><Link to="/#faq">FAQs</Link></li>
              <li><Link to="/terms">Terms of use</Link></li>
              <li><Link to="/privacy">Privacy policy</Link></li>
            </ul>
          </div>

          {/* DEVELOPER */}
          <div className="col-6 col-md-12 col-lg-2">
            <div className="ia-footer-title">Developer</div>
            <ul className="ia-footer-links">
              <li><i className="bi bi-code-slash me-1"></i>{DEVELOPER.name}</li>
              {DEVELOPER.email && (
                <li><a href={`mailto:${DEVELOPER.email}`}><i className="bi bi-envelope me-1"></i>{DEVELOPER.email}</a></li>
              )}
              {DEVELOPER.phone && (
                <li><a href={`tel:${DEVELOPER.phone}`}><i className="bi bi-telephone me-1"></i>{DEVELOPER.phone}</a></li>
              )}
              {DEVELOPER.website && (
                <li><a href={DEVELOPER.website} target="_blank" rel="noreferrer"><i className="bi bi-globe me-1"></i>Website</a></li>
              )}
            </ul>
          </div>
        </div>

        {/* BOTTOM LINE */}
        <div className="ia-footer-bottom d-flex flex-column flex-md-row justify-content-between gap-2 mt-4 pt-3 small">
          <span>© {year} Ilé Aláyọ̀. All rights reserved.</span>
          <span>Developed by <strong>{DEVELOPER.name}</strong></span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
