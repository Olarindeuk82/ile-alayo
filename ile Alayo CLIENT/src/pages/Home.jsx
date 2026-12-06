import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { NIGERIAN_STATES, PROPERTY_TYPES, RENT_PERIODS } from '../utils/constants'
import Accordion from '../components/Accordion'

// "About Ilé Aláyọ̀" questions on the home page
const ABOUT_ITEMS = [
    {
        question: "What is Ilé Aláyọ̀?",
        answer: "Ilé Aláyọ̀ means \"a home of joy\" in Yoruba. It's a place to find apartments for rent in Nigeria, listed by landlords our team has checked. You can search by state, area, type and price, see homes on a map, and chat with the landlord inside the app."
    },
    {
        question: "How does it work for renters?",
        answer: "Search for a home, save the ones you like with the heart, then message the landlord. Once you message, you'll see the full address and the landlord's phone number so you can arrange to inspect the home."
    },
    {
        question: "How does it work for landlords?",
        answer: "Create a landlord account and upload your documents. After our team approves you, you can publish listings with photos, the location and every fee. Your listings carry a Verified badge, and renters can message you directly."
    },
    {
        question: "How do you keep renters safe?",
        answer: "Every landlord is checked before they can publish. Renters can report a listing that looks fake or asks for money before viewing, and our team can hide it or suspend the account. Listings that aren't confirmed every 14 days are taken down, so old homes don't stay up."
    }
]

// Frequently asked questions on the home page
const FAQ_ITEMS = [
    {
        question: "Do I need an account to look at homes?",
        answer: "No. Anyone can search and view homes. You only need an account to save homes or message a landlord."
    },
    {
        question: "What does \"Total to move in\" mean?",
        answer: "It's the full amount you'll pay to get the keys: the first rent payment plus caution, agreement, agency and inspection fees. That way there are no surprises when you visit."
    },
    {
        question: "Are all homes priced per year?",
        answer: "Most homes are rented yearly, but some, like serviced apartments, are priced per month, week or night. Every price shows its period, e.g. ₦50,000/week, and some have a minimum stay. When you search, choose the period next to the price boxes and we'll compare homes fairly."
    },
    {
        question: "Why can't I see the full address?",
        answer: "To protect landlords, the listing shows the area only. The full address appears in your chat as soon as you message the landlord."
    },
    {
        question: "Should I pay before inspecting a home?",
        answer: "Never. Always inspect the home in person and meet the landlord or agent before paying anything. If anyone asks you to pay first, please report the listing."
    },
    {
        question: "How do I report a listing?",
        answer: "Open the home's page and click \"Report this home\" at the bottom of the right-hand column. Choose a reason, and our team will review it."
    },
    {
        question: "What happens when a home is rented out?",
        answer: "The landlord marks it as rented and it comes off the site. If you saved it, it moves to \"No longer available\" on your Saved page, and your chat with the landlord stays open."
    },
    {
        question: "How long does landlord verification take?",
        answer: "Our team reviews your documents as soon as possible. You'll get an email when you're approved, and then you can publish your listings."
    }
]

const Home = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const [state, setstate] = useState("Lagos")
    const [type, settype] = useState("")
    const [maxPrice, setmaxPrice] = useState("")
    const [per, setper] = useState("year") // what the max price is per: year, month, week or night

    // Serviced apartments are usually priced per week, so switch the price to "per week"
    const changeType = (e) => {
        settype(e.target.value)
        if (e.target.value == "serviced-apartment" && per == "year") {
            setper("week")
        }
    }

    // Open the listings page with the chosen filters in the address, e.g. /listings?state=Lagos&type=flat
    const search = (e) => {
        e.preventDefault()
        let address = `/listings?state=${state}`
        if (type) address = address + `&type=${type}`
        if (maxPrice) address = address + `&maxPrice=${maxPrice}`
        if (maxPrice && per != "year") address = address + `&per=${per}`
        navigate(address)
    }

    // Footer links like /#faq: scroll down to that section
    useEffect(() => {
        if (location.hash) {
            const section = document.getElementById(location.hash.replace("#", ""))
            if (section) section.scrollIntoView({ behavior: "smooth" })
        }
    }, [location.hash])

    return (
        <>
            {/* HERO: photo of a happy tenant under a green layer, with the white logo */}
            <section className="ia-hero ia-hero-photo py-5">
                <div className="container py-md-4">
                    <div className="row align-items-center g-4">
                        <div className="col-lg-6">
                            <img src="/brand/ile-alayo-logo-white-h144.png" alt="Ilé Aláyọ̀" className="ia-hero-logo mb-4" />
                            <h1 className="display-6 fw-bold">Your next home, minus the wahala.</h1>
                            <p className="lead opacity-75 mb-0">
                                Verified landlords. Every naira shown upfront. No surprises at inspection.
                            </p>
                        </div>

                        {/* SEARCH BOX */}
                        <div className="col-lg-6">
                            <form className="ia-search shadow" onSubmit={search}>
                                <div className="row g-2">
                                    <div className="col-sm-6">
                                        <label className="ia-label small" htmlFor="state">State</label>
                                        <select id="state" className="form-select" value={state} onChange={(e) => setstate(e.target.value)}>
                                            {NIGERIAN_STATES.map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-sm-6">
                                        <label className="ia-label small" htmlFor="type">Type</label>
                                        <select id="type" className="form-select" value={type} onChange={changeType}>
                                            <option value="">Any type</option>
                                            {PROPERTY_TYPES.map((t) => (
                                                <option key={t.value} value={t.value}>{t.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-7">
                                        <label className="ia-label small" htmlFor="maxPrice">Max rent (₦)</label>
                                        <input id="maxPrice" type="number" min="0" className="form-control" placeholder={per == "year" ? "1500000" : "50000"} value={maxPrice} onChange={(e) => setmaxPrice(e.target.value)} />
                                    </div>
                                    <div className="col-5">
                                        <label className="ia-label small" htmlFor="per">Paid</label>
                                        <select id="per" className="form-select" value={per} onChange={(e) => setper(e.target.value)}>
                                            {RENT_PERIODS.map((item) => (
                                                <option key={item.value} value={item.value}>{item.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-12 d-grid mt-2">
                                        <button type="submit" className="btn btn-primary btn-lg">
                                            <i className="bi bi-search me-2"></i>Search homes
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {/* WHY ILE ALAYO */}
            <section className="container py-5">
                <div className="row g-4 text-center">
                    <div className="col-md-4">
                        <span className="ia-step-icon mb-3"><i className="bi bi-patch-check"></i></span>
                        <h2 className="h5">Verified landlords</h2>
                        <p className="text-secondary mb-0">Every landlord is checked by our team before their listings go live.</p>
                    </div>
                    <div className="col-md-4">
                        <span className="ia-step-icon mb-3"><i className="bi bi-cash-coin"></i></span>
                        <h2 className="h5">Full cost upfront</h2>
                        <p className="text-secondary mb-0">Rent plus caution, agreement, agency and inspection fees, all in one number.</p>
                    </div>
                    <div className="col-md-4">
                        <span className="ia-step-icon mb-3"><i className="bi bi-geo-alt"></i></span>
                        <h2 className="h5">Search on a map</h2>
                        <p className="text-secondary mb-0">See where homes are, then chat with the landlord inside the app.</p>
                    </div>
                </div>
            </section>

            {/* ABOUT AND FAQ */}
            <section className="container pb-5">
                <div className="row g-5">
                    <div className="col-lg-5" id="about">
                        <span className="ia-section-tag">About us</span>
                        <h2 className="h3 mt-2 mb-2">About Ilé Aláyọ̀</h2>
                        <p className="text-secondary mb-4">A simpler, safer way to rent a home in Nigeria.</p>
                        <Accordion items={ABOUT_ITEMS} />
                    </div>
                    <div className="col-lg-7" id="faq">
                        <span className="ia-section-tag">FAQs</span>
                        <h2 className="h3 mt-2 mb-2">Frequently asked questions</h2>
                        <p className="text-secondary mb-4">Quick answers to what renters and landlords ask most.</p>
                        <Accordion items={FAQ_ITEMS} />
                    </div>
                </div>
            </section>

            {/* FOR LANDLORDS */}
            <section className="ia-canvas py-5">
                <div className="container d-md-flex align-items-center justify-content-between gap-4">
                    <div>
                        <h2 className="h4 mb-1">Have an apartment to rent?</h2>
                        <p className="text-secondary mb-3 mb-md-0">Get verified once and list in under 10 minutes.</p>
                    </div>
                    <Link to="/register?role=landlord" className="btn btn-primary btn-lg">List a home</Link>
                </div>
            </section>
        </>
    )
}

export default Home
