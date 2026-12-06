// Moves a map point 150 to 400 metres in a random direction.
// Renters see this "approximate" pin, so nobody can find the exact house
// before chatting with the landlord.
const blurLocation = (longitude, latitude) => {
    const distanceInMetres = 150 + Math.random() * 250
    const direction = Math.random() * 2 * Math.PI

    // About 111,320 metres in one degree of latitude
    const metresPerDegree = 111320
    const latitudeChange = (distanceInMetres * Math.cos(direction)) / metresPerDegree
    const longitudeChange = (distanceInMetres * Math.sin(direction)) / (metresPerDegree * Math.cos(latitude * Math.PI / 180))

    const newLongitude = Number((longitude + longitudeChange).toFixed(6))
    const newLatitude = Number((latitude + latitudeChange).toFixed(6))

    return [newLongitude, newLatitude]
}

module.exports = { blurLocation }
