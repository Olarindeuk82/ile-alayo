import React, { useRef, useState } from 'react'
import { TileLayer } from 'react-leaflet'

// Map pictures. We try them in order: if one server can't be reached, we move to the next.
// (Some Nigerian networks block OpenStreetMap's main server, so the backups matter.)
const MAP_PROVIDERS = [
    {
        name: "OpenStreetMap",
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    },
    {
        name: "OpenStreetMap (HOT)",
        url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, tiles by HOT'
    },
    {
        name: "Esri",
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
    }
]

// Put this inside any <MapContainer>. It shows the map pictures and switches server if they fail.
const MapTiles = () => {
    const [providerIndex, setproviderIndex] = useState(0)
    // A ref counts instantly, even when many map pictures fail at the same moment
    const tileErrors = useRef(0)

    const handleTileError = () => {
        tileErrors.current = tileErrors.current + 1
        const nextIndex = providerIndex + 1
        if (tileErrors.current >= 4 && nextIndex < MAP_PROVIDERS.length) {
            console.log(`${MAP_PROVIDERS[providerIndex].name} map not loading, switching to ${MAP_PROVIDERS[nextIndex].name}`)
            tileErrors.current = 0
            setproviderIndex(nextIndex)
        }
    }

    return (
        // "key" makes React rebuild the layer when we switch provider
        <TileLayer
            key={providerIndex}
            attribution={MAP_PROVIDERS[providerIndex].attribution}
            url={MAP_PROVIDERS[providerIndex].url}
            eventHandlers={{ tileerror: handleTileError }}
        />
    )
}

export default MapTiles
