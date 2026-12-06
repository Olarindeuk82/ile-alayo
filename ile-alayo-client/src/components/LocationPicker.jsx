import React, { useState } from 'react'
import { MapContainer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import MapTiles from './MapTiles'

// Our own green pin (Leaflet's default blue pin image doesn't load with Vite)
const greenPin = L.divIcon({
    className: "ia-map-pin",
    html: '<i class="bi bi-geo-alt-fill"></i>',
    iconSize: [36, 36],
    iconAnchor: [18, 34]
})

// fetch() that gives up after 6 seconds instead of waiting forever
const fetchWithTimeout = async (url) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    try {
        const response = await fetch(url, { signal: controller.signal })
        return await response.json()
    } finally {
        clearTimeout(timer)
    }
}

// Searches a place in Nigeria. Returns [lat, lng], or null if nothing was found.
// Tries OpenStreetMap's search first, then Photon (another free search) if the first one can't be reached.
const searchPlace = async (text) => {
    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=ng&limit=1&q=${encodeURIComponent(text)}`
        const results = await fetchWithTimeout(url)
        if (results.length == 0) return null
        return [Number(results[0].lat), Number(results[0].lon)]
    } catch (error) {
        console.log("OpenStreetMap search failed, trying Photon", error);
    }

    // Photon has no "Nigeria only" option, so we ask for 10 results and keep the first one in Nigeria
    const url = `https://photon.komoot.io/api/?limit=10&lat=6.5244&lon=3.3792&q=${encodeURIComponent(text)}`
    const data = await fetchWithTimeout(url)
    for (let i = 0; i < data.features.length; i++) {
        const place = data.features[i]
        if (place.properties.countrycode == "NG") {
            // Photon gives [longitude, latitude]
            return [place.geometry.coordinates[1], place.geometry.coordinates[0]]
        }
    }
    return null
}

// Lagos, used when there's no pin yet
const DEFAULT_CENTER = [6.5244, 3.3792]

// Listens for clicks on the map and moves the pin there
const ClickToPlacePin = ({ onChange }) => {
    useMapEvents({
        click: (event) => {
            onChange(event.latlng.lat, event.latlng.lng)
        }
    })
    return null
}

// Map where the landlord drops a pin on the property.
// latitude / longitude: the current pin (empty if none). onChange(lat, lng) is called when it moves.
const LocationPicker = ({ latitude, longitude, onChange }) => {
    const [map, setmap] = useState(null)
    const [search, setsearch] = useState("")
    const [searching, setsearching] = useState(false)
    const [note, setnote] = useState("")
    const hasPin = latitude !== "" && longitude !== "" && latitude != null && longitude != null

    let center = DEFAULT_CENTER
    if (hasPin) {
        center = [Number(latitude), Number(longitude)]
    }

    const placePin = (lat, lng) => {
        // keep 6 decimal places (about 10cm), that's plenty
        onChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)))
    }

    // Find a street or area using OpenStreetMap's free search
    const findPlace = async () => {
        if (search.trim().length < 3) return
        setsearching(true)
        setnote("")
        try {
            const found = await searchPlace(search)
            if (!found) {
                setnote("We couldn't find that place. Try a nearby landmark or the area name.")
            } else {
                map.flyTo(found, 16)
                placePin(found[0], found[1])
                setnote("Pin placed near there. Drag it or click the exact spot.")
            }
        } catch (error) {
            console.log(error);
            setnote("Search isn't working right now. Zoom in and click on the map instead.")
        }
        setsearching(false)
    }

    // For landlords standing at the property with their phone
    const useMyLocation = () => {
        if (!navigator.geolocation) {
            setnote("Your browser can't share your location")
            return
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude
                const lng = position.coords.longitude
                map.flyTo([lat, lng], 17)
                placePin(lat, lng)
                setnote("Pin placed at your current location")
            },
            () => setnote("Location permission was blocked. Search or click on the map instead.")
        )
    }

    return (
        <div>
            {/* SEARCH BOX */}
            <div className="input-group mb-2">
                <input
                    className="form-control"
                    placeholder="Search a street, estate or landmark"
                    value={search}
                    onChange={(e) => setsearch(e.target.value)}
                    onKeyDown={(e) => {
                        // Enter searches instead of submitting the whole form
                        if (e.key == "Enter") {
                            e.preventDefault()
                            findPlace()
                        }
                    }}
                />
                <button type="button" className="btn btn-outline-primary" onClick={findPlace} disabled={searching}>
                    {searching ? "Finding..." : "Find"}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={useMyLocation} title="Use my location">
                    <i className="bi bi-crosshair"></i>
                </button>
            </div>

            {/* THE MAP */}
            <MapContainer center={center} zoom={hasPin ? 16 : 12} className="ia-map" ref={setmap}>
                <MapTiles />
                <ClickToPlacePin onChange={placePin} />
                {hasPin && (
                    <Marker
                        position={[Number(latitude), Number(longitude)]}
                        icon={greenPin}
                        draggable={true}
                        eventHandlers={{
                            dragend: (event) => {
                                const point = event.target.getLatLng()
                                placePin(point.lat, point.lng)
                            }
                        }}
                    />
                )}
            </MapContainer>

            <small className="text-secondary d-block mt-1">
                {note || (hasPin ? "Drag the pin to adjust it." : "Click on the map to drop a pin on the property.")}
                {" "}Renters only see an approximate location, never the exact spot, until they message you.
            </small>
        </div>
    )
}

export default LocationPicker
