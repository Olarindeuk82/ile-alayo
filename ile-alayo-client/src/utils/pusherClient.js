import Pusher from 'pusher-js'
import Cookies from 'universal-cookie'

const cookies = new Cookies()

// One live connection to Pusher for the whole app.
// Pusher delivers new chat messages instantly, without refreshing the page.
let pusher = null
let pusherToken = ""

// Gives back the connection, creating it if needed.
// Returns null when the user is logged out or the Pusher keys aren't in the client .env.
export const getPusher = () => {
    const token = cookies.get("token")
    if (!import.meta.env.VITE_PUSHER_KEY || !token) {
        return null
    }

    // Already connected with this login
    if (pusher && pusherToken == token) {
        return pusher
    }

    // A different person logged in: close the old connection first
    if (pusher) {
        pusher.disconnect()
    }

    pusher = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
        cluster: import.meta.env.VITE_PUSHER_CLUSTER,
        // private channels: Pusher asks the API (/pusher/auth) if this user may listen
        channelAuthorization: {
            endpoint: `${import.meta.env.VITE_BASE_URL}/pusher/auth`,
            transport: "ajax",
            headers: { Authorization: `Bearer ${token}` }
        }
    })
    pusherToken = token
    return pusher
}

// Close the connection (on log out)
export const stopPusher = () => {
    if (pusher) {
        pusher.disconnect()
    }
    pusher = null
    pusherToken = ""
}
