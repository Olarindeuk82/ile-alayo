import React from 'react'
import { Link } from 'react-router-dom'

const NotFound = () => {
    return (
        <div className="container py-5 text-center">
            <h1 className="display-6">Page not found</h1>
            <p className="text-secondary">The page you're looking for doesn't exist or has moved.</p>
            <Link to="/" className="btn btn-primary">Go home</Link>
        </div>
    )
}

export default NotFound
