import { Link } from 'react-router-dom'
import { CONTACT_EMAIL, LEGAL_UPDATED } from '../utils/constants'

// Terms of use. Plain language, one section per topic.
const Terms = () => {
    return (
        <div className="container py-5 ia-legal">
            <h1 className="h2 mb-1">Terms of use</h1>
            <p className="text-secondary">Last updated: {LEGAL_UPDATED}</p>

            <p>
                Welcome to Ilé Aláyọ̀. These terms explain the rules for using our website. By creating an account
                or using the site, you agree to them. Please also read our <Link to="/privacy">Privacy policy</Link>,
                which explains how we handle your information.
            </p>

            <h2>1. What Ilé Aláyọ̀ is</h2>
            <p>
                Ilé Aláyọ̀ is an online marketplace where landlords and agents list homes for rent in Nigeria, and
                renters search for homes and contact them. We are <strong>not</strong> a landlord, an agent or a party
                to any tenancy agreement. Any agreement to rent a home is between the renter and the landlord.
            </p>

            <h2>2. Who can use it</h2>
            <ul>
                <li>You must be at least 18 years old.</li>
                <li>You must give true details when you sign up, and keep them up to date.</li>
                <li>You are responsible for keeping your password safe and for everything done with your account.</li>
                <li>One person, one account. Don't create accounts for other people without their permission.</li>
            </ul>

            <h2>3. Rules for landlords and agents</h2>
            <ul>
                <li>You must be the owner of the home, or have the owner's permission to rent it out.</li>
                <li>Before you can publish, our team checks your identity and proof of ownership or permission.</li>
                <li>Listings must be honest: real photos of the actual home, the correct location, and every fee the renter will pay.</li>
                <li>Never ask a renter to pay any money before they have inspected the home in person.</li>
                <li>Mark a home as rented, or remove it, as soon as it is no longer available. Listings that aren't confirmed every 14 days are taken down automatically.</li>
                <li>Only use renters' details (such as phone numbers) to talk about the home they asked about.</li>
            </ul>

            <h2>4. Advice for renters</h2>
            <ul>
                <li>Always inspect the home in person and meet the landlord or agent before you pay anything.</li>
                <li>Check documents and agreements carefully before signing.</li>
                <li>If a listing looks fake, or anyone asks you to pay before viewing, please report it.</li>
            </ul>
            <p>
                Verification lowers the risk of fraud, but it can't remove it completely. We can't promise that every
                listing or person on the site is genuine, so please take care.
            </p>

            <h2>5. Things you must not do</h2>
            <ul>
                <li>Post fake, misleading or duplicate listings, or photos you don't have the right to use.</li>
                <li>Scam, threaten, harass or insult other users.</li>
                <li>Use the site for anything illegal.</li>
                <li>Copy listings or users' details off the site, or try to break or overload the site.</li>
            </ul>

            <h2>6. What you post</h2>
            <p>
                You keep ownership of the photos and text you post. By posting them, you allow Ilé Aláyọ̀ to show them
                on the site, and to resize or compress them so pages load quickly. You are responsible for what you post.
            </p>

            <h2>7. Reports, hiding and suspension</h2>
            <p>
                Anyone can report a listing. Our team may hide a listing, or suspend an account, if we believe it breaks
                these terms or puts other users at risk. We will usually tell you why by email.
            </p>

            <h2>8. Cost</h2>
            <p>
                Ilé Aláyọ̀ is currently free to use. If we introduce paid features in future, we will tell you
                the price before you pay for anything.
            </p>

            <h2>9. Limits of our responsibility</h2>
            <p>
                We provide the site "as it is". We work hard to keep it running and safe, but we can't promise it will
                always be available or free of mistakes. As far as the law allows, Ilé Aláyọ̀ is not responsible for
                losses that come from dealings between renters and landlords, including payments, the condition of a
                home, or a tenancy agreement.
            </p>

            <h2>10. Closing your account</h2>
            <p>
                You can ask us to close your account at any time by emailing us. We may close accounts that break these terms.
            </p>

            <h2>11. Changes to these terms</h2>
            <p>
                We may update these terms from time to time. When we make important changes, we will update the date at
                the top of this page and, where it makes sense, let you know by email.
            </p>

            <h2>12. The law that applies</h2>
            <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>

            <h2>13. Contact us</h2>
            <p>
                Questions about these terms? Email us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
        </div>
    )
}

export default Terms
