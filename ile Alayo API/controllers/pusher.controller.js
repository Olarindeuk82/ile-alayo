const pusher = require("../utils/pusher")
const ConversationModel = require("../models/conversation.model")

// Before a browser can listen to a private channel, Pusher asks us if it's allowed.
// Users may only listen to:
//   private-user-<their id>            (their own inbox)
//   private-conversation-<chat id>     (chats they are part of)
const authorizeChannel = async (req, res) => {
    const socketId = req.body.socket_id
    const channel = req.body.channel_name
    const userId = String(req.user._id)

    if (!pusher) {
        return res.status(503).send({
            message: "Chat is not set up yet (add the Pusher keys to .env)"
        })
    }

    try {
        // Their own inbox channel
        if (channel == `private-user-${userId}`) {
            const auth = pusher.authorizeChannel(socketId, channel)
            return res.status(200).send(auth)
        }

        // A conversation channel
        if (channel && channel.startsWith("private-conversation-")) {
            const conversationId = channel.replace("private-conversation-", "")
            const conversation = await ConversationModel.findById(conversationId)

            const isRenter = conversation && String(conversation.renter) == userId
            const isLandlord = conversation && String(conversation.landlord) == userId

            if (isRenter || isLandlord) {
                const auth = pusher.authorizeChannel(socketId, channel)
                return res.status(200).send(auth)
            }
        }

        res.status(403).send({
            message: "You can't listen to this chat"
        })
    } catch (error) {
        console.log(error);
        res.status(403).send({
            message: "You can't listen to this chat"
        })
    }
}

module.exports = { authorizeChannel }
