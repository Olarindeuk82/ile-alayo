const mongoose = require("mongoose");
const ConversationModel = require("../models/conversation.model");
const MessageModel = require("../models/message.model");
const ListingModel = require("../models/listing.model");
const pusher = require("../utils/pusher")
const { sendNewMessageEmail } = require("../utils/mailer")
// On Vercel, waitUntil keeps the function alive until the background email is sent.
// On your PC it simply lets the email run in the background.
const { waitUntil } = require("@vercel/functions")

const MAX_LENGTH = 2000
const EMAIL_GAP_MINUTES = 30 // email someone about new messages at most once every 30 minutes per chat

// ---------- small helpers ----------

// Is this user the renter or the landlord in this conversation?
const roleInChat = (conversation, userId) => {
    if (String(conversation.renter._id || conversation.renter) == String(userId)) return "renter"
    if (String(conversation.landlord._id || conversation.landlord) == String(userId)) return "landlord"
    return null
}

// The other person's details. Phone numbers are only shared inside a chat.
const personInfo = (person) => {
    if (!person) return null
    return {
        id: person._id,
        firstname: person.firstname,
        lastname: person.lastname,
        photo: person.photo ? person.photo.secure_url : "",
        phone: person.phone || "",
        verified: person.landlordStatus == "approved"
    }
}

// Emails the other person about a new message,
// but only if we haven't emailed them about this chat in the last 30 minutes.
const emailIfDue = async (conversationId, senderRole, senderName) => {
    try {
        const lastEmailField = senderRole == "renter" ? "landlordLastEmailAt" : "renterLastEmailAt"
        const full = await ConversationModel.findById(conversationId)
            .populate("renter", "firstname email")
            .populate("landlord", "firstname email")
            .populate("listing", "title")
        if (!full) return

        const lastEmail = full[lastEmailField]
        const gap = EMAIL_GAP_MINUTES * 60 * 1000
        if (lastEmail && Date.now() - lastEmail.getTime() < gap) return

        const receiver = senderRole == "renter" ? full.landlord : full.renter
        await sendNewMessageEmail(receiver, senderName, full.listing ? full.listing.title : "a home", conversationId)

        // Remember when we emailed, so we don't email again within 30 minutes
        await ConversationModel.updateOne({ _id: conversationId }, { [lastEmailField]: new Date() })
    } catch (error) {
        // A failed email should never stop the message from being sent
        console.log("Message email failed:", error.message || error);
    }
}

// Saves a message, updates the conversation, and tells the other person (live + email)
const saveAndDeliver = async (conversation, sender, text) => {
    const message = await MessageModel.create({
        conversation: conversation._id,
        sender: sender._id,
        text: text
    })

    // Update the conversation preview, and add 1 to the other person's unread count
    const senderRole = roleInChat(conversation, sender._id)
    conversation.lastMessageAt = message.createdAt
    conversation.lastMessageText = text.slice(0, 120)
    if (senderRole == "renter") {
        conversation.landlordUnread = conversation.landlordUnread + 1
    } else {
        conversation.renterUnread = conversation.renterUnread + 1
    }
    await conversation.save()

    const receiverId = senderRole == "renter" ? conversation.landlord : conversation.renter

    const messageData = {
        _id: message._id,
        conversation: conversation._id,
        sender: sender._id,
        text: message.text,
        createdAt: message.createdAt
    }

    // LIVE: Pusher pushes the message to anyone with the chat open,
    // and pings the receiver's inbox so their unread badge updates.
    if (pusher) {
        try {
            await pusher.trigger(`private-conversation-${conversation._id}`, "new-message", messageData)
            await pusher.trigger(`private-user-${receiverId}`, "inbox-update", { conversationId: conversation._id })
        } catch (error) {
            console.log("Pusher error:", error.message || error);
        }
    }

    // EMAIL: sent in the background, so the sender doesn't wait for Gmail.
    // No "await" here on purpose. The message is already saved and delivered.
    waitUntil(emailIfDue(conversation._id, senderRole, sender.firstname))

    return messageData
}

// Checks the message text. Returns an error message, or "" when it's fine.
const checkText = (text) => {
    if (!text || !text.trim()) return "Type a message"
    if (text.trim().length > MAX_LENGTH) return `Messages can be up to ${MAX_LENGTH} characters`
    return ""
}

// ---------- controllers ----------

// A renter messages a landlord from a listing page.
// The first message starts the conversation; after that it's added to the same chat.
const startConversation = async (req, res) => {
    const { listingId, text } = req.body
    try {
        const problem = checkText(text)
        if (problem) {
            return res.status(400).send({
                message: problem
            })
        }
        if (!mongoose.Types.ObjectId.isValid(listingId)) {
            return res.status(404).send({
                message: "Home not found"
            })
        }

        const listing = await ListingModel.findOne({ _id: listingId, status: "active" })
        if (!listing) {
            return res.status(404).send({
                message: "This home is no longer available"
            })
        }

        // One conversation per renter per listing
        let conversation = await ConversationModel.findOne({ listing: listing._id, renter: req.user._id })
        if (!conversation) {
            conversation = await ConversationModel.create({
                listing: listing._id,
                renter: req.user._id,
                landlord: listing.landlord
            })
        }

        await saveAndDeliver(conversation, req.user, text.trim())

        res.status(200).send({
            message: "Message sent",
            data: { conversationId: conversation._id }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not send your message, try again"
        })
    }
}

// The inbox: all my conversations, latest first
const getConversations = async (req, res) => {
    try {
        const myId = req.user._id
        const conversations = await ConversationModel.find({ $or: [{ renter: myId }, { landlord: myId }] })
            .sort({ lastMessageAt: -1 })
            .populate("listing", "title images rent rentPeriod area state status")
            .populate("renter", "firstname lastname photo landlordStatus")
            .populate("landlord", "firstname lastname photo landlordStatus")

        let list = []
        for (let i = 0; i < conversations.length; i++) {
            const conversation = conversations[i]
            const myRole = roleInChat(conversation, myId)
            const other = myRole == "renter" ? conversation.landlord : conversation.renter
            const listing = conversation.listing

            let otherInfo = personInfo(other)
            if (otherInfo) otherInfo.phone = undefined // phone only shows inside the chat itself

            list.push({
                id: conversation._id,
                myRole: myRole,
                other: otherInfo,
                listing: listing ? {
                    id: listing._id,
                    title: listing.title,
                    cover: listing.images.length > 0 ? listing.images[0].secure_url : "",
                    rent: listing.rent,
                    rentPeriod: listing.rentPeriod || "year",
                    area: listing.area,
                    state: listing.state,
                    available: listing.status == "active",
                    rented: listing.status == "rented"
                } : null,
                lastMessageText: conversation.lastMessageText,
                lastMessageAt: conversation.lastMessageAt,
                unread: myRole == "renter" ? conversation.renterUnread : conversation.landlordUnread
            })
        }

        res.status(200).send({
            message: "Conversations fetched",
            data: list
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load your messages"
        })
    }
}

// Total unread messages, for the badge in the navbar
const getUnreadCount = async (req, res) => {
    try {
        const myId = req.user._id
        const conversations = await ConversationModel.find({ $or: [{ renter: myId }, { landlord: myId }] })
            .select("renter landlord renterUnread landlordUnread")

        let total = 0
        for (let i = 0; i < conversations.length; i++) {
            if (roleInChat(conversations[i], myId) == "renter") {
                total = total + conversations[i].renterUnread
            } else {
                total = total + conversations[i].landlordUnread
            }
        }

        res.status(200).send({
            message: "Unread count fetched",
            data: { unread: total }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load unread count"
        })
    }
}

// One chat: the messages, the other person, and the home.
// Opening it marks my messages as read.
const getConversation = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({
                message: "Chat not found"
            })
        }

        const conversation = await ConversationModel.findById(id)
            .populate("renter", "firstname lastname photo phone landlordStatus")
            .populate("landlord", "firstname lastname photo phone landlordStatus")
            // The real address is shared once a chat exists, so the renter can go and inspect
            .populate("listing", "title images rent rentPeriod minStay totalUpfront area city state status address")

        if (!conversation) {
            return res.status(404).send({
                message: "Chat not found"
            })
        }

        const myRole = roleInChat(conversation, req.user._id)
        if (!myRole) {
            return res.status(403).send({
                message: "You're not part of this chat"
            })
        }

        // The last 200 messages, oldest at the top
        const latest = await MessageModel.find({ conversation: conversation._id })
            .sort({ createdAt: -1 })
            .limit(200)
        let messages = []
        for (let i = latest.length - 1; i >= 0; i--) {
            messages.push({
                _id: latest[i]._id,
                sender: latest[i].sender,
                text: latest[i].text,
                createdAt: latest[i].createdAt,
                readAt: latest[i].readAt
            })
        }

        // Mark everything sent to me as read
        const other = myRole == "renter" ? conversation.landlord : conversation.renter
        await MessageModel.updateMany(
            { conversation: conversation._id, sender: other._id, readAt: null },
            { readAt: new Date() }
        )
        if (myRole == "renter") {
            conversation.renterUnread = 0
        } else {
            conversation.landlordUnread = 0
        }
        await conversation.save()

        const listing = conversation.listing
        res.status(200).send({
            message: "Chat fetched",
            data: {
                id: conversation._id,
                myRole: myRole,
                other: personInfo(other),
                listing: listing ? {
                    id: listing._id,
                    title: listing.title,
                    cover: listing.images.length > 0 ? listing.images[0].secure_url : "",
                    rent: listing.rent,
                    rentPeriod: listing.rentPeriod || "year",
                    totalUpfront: listing.totalUpfront,
                    area: listing.area,
                    city: listing.city,
                    state: listing.state,
                    address: listing.address,
                    available: listing.status == "active",
                    rented: listing.status == "rented"
                } : null,
                messages: messages
            }
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not load this chat"
        })
    }
}

// Reply inside an existing chat (renter or landlord)
const sendMessage = async (req, res) => {
    const { id } = req.params
    const { text } = req.body
    try {
        const problem = checkText(text)
        if (problem) {
            return res.status(400).send({
                message: problem
            })
        }
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({
                message: "Chat not found"
            })
        }

        const conversation = await ConversationModel.findById(id)
        if (!conversation || !roleInChat(conversation, req.user._id)) {
            return res.status(404).send({
                message: "Chat not found"
            })
        }

        const message = await saveAndDeliver(conversation, req.user, text.trim())

        res.status(200).send({
            message: "Message sent",
            data: message
        })
    } catch (error) {
        console.log(error);
        res.status(400).send({
            message: "Could not send, try again"
        })
    }
}

// Called while a chat is open and a new message arrives, so it doesn't count as unread
const markRead = async (req, res) => {
    const { id } = req.params
    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).send({ message: "Chat not found" })
        }
        const conversation = await ConversationModel.findById(id)
        const myRole = conversation ? roleInChat(conversation, req.user._id) : null
        if (!myRole) {
            return res.status(404).send({ message: "Chat not found" })
        }

        const otherId = myRole == "renter" ? conversation.landlord : conversation.renter
        await MessageModel.updateMany(
            { conversation: conversation._id, sender: otherId, readAt: null },
            { readAt: new Date() }
        )
        if (myRole == "renter") {
            conversation.renterUnread = 0
        } else {
            conversation.landlordUnread = 0
        }
        await conversation.save()

        res.status(200).send({ message: "Marked as read" })
    } catch (error) {
        console.log(error);
        res.status(400).send({ message: "Could not update" })
    }
}

module.exports = {
    saveAndDeliver,
    startConversation,
    getConversations,
    getUnreadCount,
    getConversation,
    sendMessage,
    markRead
}
