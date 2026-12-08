// Turns any file into a base64 string the API can accept
export const readAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error("Could not read this file"))
        reader.readAsDataURL(file)
    })
}

// Phone photos are often 4 to 8MB, too big to upload.
// This shrinks an image so its longest side is at most 1600px,
// and returns it as a base64 JPEG (usually under 500KB). Text on an ID stays readable.
export const shrinkImage = async (file) => {
    const original = await readAsBase64(file)

    return new Promise((resolve, reject) => {
        const img = new Image()

        img.onload = () => {
            const maxSize = 1600
            let width = img.width
            let height = img.height

            if (width > maxSize || height > maxSize) {
                if (width > height) {
                    height = Math.round(height * maxSize / width)
                    width = maxSize
                } else {
                    width = Math.round(width * maxSize / height)
                    height = maxSize
                }
            }

            // Draw the image smaller on a hidden canvas, then save it as JPEG
            const canvas = document.createElement("canvas")
            canvas.width = width
            canvas.height = height
            const context = canvas.getContext("2d")
            context.fillStyle = "#ffffff" // white background for transparent PNGs
            context.fillRect(0, 0, width, height)
            context.drawImage(img, 0, 0, width, height)

            resolve(canvas.toDataURL("image/jpeg", 0.85))
        }

        img.onerror = () => reject(new Error("Could not read this image"))
        img.src = original
    })
}
