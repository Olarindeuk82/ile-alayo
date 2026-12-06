// Pusher does the job Socket.io would do on a normal server:
// it keeps the live connection to each browser so new chat messages show up instantly.
// Our API saves the message to MongoDB, then tells Pusher to deliver it.
const Pusher = require("pusher")

let pusher = null

// Only start Pusher when the keys are in .env (so the app still runs without them)
if (process.env.PUSHER_APP_ID && process.env.PUSHER_KEY && process.env.PUSHER_SECRET) {
    pusher = new Pusher({
        appId: process.env.PUSHER_APP_ID,
        key: process.env.PUSHER_KEY,
        secret: process.env.PUSHER_SECRET,
        cluster: process.env.PUSHER_CLUSTER,
        useTLS: true
    })
}

module.exports = pusher
