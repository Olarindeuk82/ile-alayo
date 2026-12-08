import { Link } from 'react-router-dom'
import { CONTACT_EMAIL, LEGAL_UPDATED } from '../utils/constants'

// Privacy policy: what the app collects, why, who sees it, and the user's rights
// under the Nigeria Data Protection Act 2023.
const Privacy = () => {
    return (
        <div className="container py-5 ia-legal">
            <h1 className="h2 mb-1">Privacy policy</h1>
            <p className="text-secondary">Last updated: {LEGAL_UPDATED}</p>

            <p>
                This policy explains what information Ilé Aláyọ̀ collects, why we collect it, who can see it, and the
                choices you have. We follow the Nigeria Data Protection Act 2023. If anything is unclear, please
                <a href={`mailto:${CONTACT_EMAIL}`}> contact us</a>.
            </p>

            <h2>1. Information we collect</h2>
            <p><strong>From everyone with an account</strong></p>
            <ul>
                <li>Your name, email address and password. Passwords are scrambled (hashed), so we can never see them.</li>
                <li>Your phone number and profile photo, if you add them. Landlords must give a phone number.</li>
                <li>Homes you save, and messages you send and receive on the site.</li>
            </ul>
            <p><strong>From landlords and agents</strong></p>
            <ul>
                <li>An identity document, such as a NIN slip, driver's licence, international passport or voter's card.</li>
                <li>Proof of ownership or permission, such as a C of O, deed of assignment, tenement rate, utility bill or a letter from the owner.</li>
                <li>Listing details: photos, prices, the home's full address and its exact location on the map.</li>
            </ul>
            <p><strong>When you use the site</strong></p>
            <ul>
                <li>Basic technical information, such as your IP address and browser type, which our hosting and map providers receive when your browser loads pages and maps.</li>
            </ul>

            <h2>2. Why we use it</h2>
            <ul>
                <li>To create and run your account, and to let you log in.</li>
                <li>To check that landlords are who they say they are, before they can publish.</li>
                <li>To show listings, and to let renters and landlords message each other.</li>
                <li>To send emails you need: confirming your email, password resets, new message alerts, listing reminders and decisions from our team.</li>
                <li>To keep the site safe: reviewing reports, hiding fake listings and suspending accounts that break our <Link to="/terms">Terms of use</Link>.</li>
            </ul>
            <p>We do not sell your information, and we do not use it for advertising.</p>

            <h2>3. Who can see your information</h2>
            <ul>
                <li><strong>Everyone:</strong> listing photos, prices, the area, an approximate map circle, and the landlord's first name and initial.</li>
                <li><strong>The renter and landlord in a chat:</strong> once a renter messages a landlord, the renter sees the home's full address, and both see each other's name and phone number.</li>
                <li><strong>Our admin team only:</strong> landlord identity and ownership documents, reports, and account details needed to keep the site safe.</li>
            </ul>

            <h2>4. Services that help us run the site</h2>
            <p>We use trusted providers to store and deliver information for us. They only use it to provide their service to us:</p>
            <ul>
                <li><strong>MongoDB Atlas</strong>: our database, where accounts, listings and messages are stored.</li>
                <li><strong>Cloudinary</strong>: stores listing photos, profile photos and verification documents.</li>
                <li><strong>Pusher</strong>: delivers chat messages instantly.</li>
                <li><strong>Vercel</strong>: hosts the website.</li>
                <li><strong>Google (Gmail)</strong>: sends our emails.</li>
                <li><strong>OpenStreetMap and map tile providers</strong>: show the maps.</li>
            </ul>
            <p>Some of these providers store information on servers outside Nigeria. We choose providers that protect information properly.</p>

            <h2>5. How long we keep it</h2>
            <ul>
                <li>Account details, listings and messages: while your account is open.</li>
                <li>Verification documents: while you have a landlord account, so we can review them again if needed.</li>
                <li>When an account is closed, we delete or anonymise its information within a reasonable time, unless we must keep some of it to deal with fraud, a dispute or a legal requirement.</li>
            </ul>

            <h2>6. Your rights</h2>
            <p>Under the Nigeria Data Protection Act 2023, you can ask us to:</p>
            <ul>
                <li>Give you a copy of the information we hold about you.</li>
                <li>Correct information that is wrong.</li>
                <li>Delete your information and close your account.</li>
                <li>Stop or limit how we use your information.</li>
                <li>Withdraw your consent where we rely on it.</li>
            </ul>
            <p>
                Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the email address on your account,
                and we'll reply as soon as we can. If you're not happy with our answer, you can complain to the
                Nigeria Data Protection Commission (NDPC).
            </p>

            <h2>7. Keeping it safe</h2>
            <p>
                Passwords are hashed, connections to the site are encrypted (HTTPS), and verification documents can only be
                opened by our admin team. No website is 100% secure, so please use a strong password that you don't use anywhere else.
            </p>

            <h2>8. Children</h2>
            <p>Ilé Aláyọ̀ is for adults aged 18 and over. We don't knowingly collect information from anyone under 18.</p>

            <h2>9. Changes to this policy</h2>
            <p>
                If we change this policy, we'll update the date at the top. For important changes, we'll also let you know by email.
            </p>

            <h2>10. Contact us</h2>
            <p>
                For anything about your privacy, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
        </div>
    )
}

export default Privacy
