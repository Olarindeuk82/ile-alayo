// Makes Cloudinary photos lighter, so pages load fast on mobile data.
//
// Cloudinary can resize and compress a photo on the fly if we add a few
// instructions to its address, right after "/upload/":
//   f_auto   = send the best format for this browser (often WebP, which is much smaller)
//   q_auto   = compress it as much as possible without it looking worse
//   w_600    = make it 600 pixels wide
//   c_limit  = only ever make photos smaller, never stretch small ones
//
// Example:
//   https://res.cloudinary.com/demo/image/upload/v123/ile-alayo/listings/abc.jpg
// becomes
//   https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600,c_limit/v123/ile-alayo/listings/abc.jpg

export const smallPhoto = (url, width) => {
    if (!url) return ""

    // Only change Cloudinary photo addresses. Anything else (e.g. a photo being
    // previewed before upload) is returned as it is.
    if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
        return url
    }

    return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width},c_limit/`)
}

// Sizes we use around the app, so the same kind of photo is always the same size
export const PHOTO_SIZE = {
    full: 1200,    // the big photo on a home's details page
    card: 600,     // listing cards on Find a home and Saved homes
    popup: 400,    // the small card on the map
    thumb: 240,    // small previews (My listings, admin, chat, confirm box, form)
    avatar: 120    // profile photos
}
