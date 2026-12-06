import React from 'react'

// Placeholder for screens we build in the next steps
const ComingSoon = ({ title, icon = "bi-hammer", text = "This screen is coming in the next build step." }) => {
    return (
        <div className="container py-5 text-center">
            <span className="ia-step-icon mb-3"><i className={`bi ${icon}`}></i></span>
            <h1 className="h3">{title}</h1>
            <p className="text-secondary mx-auto" style={{ maxWidth: 520 }}>{text}</p>
        </div>
    )
}

export default ComingSoon
