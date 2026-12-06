import React, { useEffect, useRef, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import { getPusher } from '../utils/pusherClient'
import { formatNaira, perPeriod } from '../utils/constants'

const cookies = new Cookies()

// "14:05" for today, "3 Dec, 14:05" for older messages
const messageTime = (date) => {
    const when = new Date(date)
    const time = when.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })
    const isToday = when.toDateString() == new Date().toDateString()
    if (isToday) return time
    return when.toLocaleDateString("en-NG", { day: "numeric", month: "short" }) + ", " + time
}

// One open chat. conversationId comes from the address (/messages/:id).
// onActivity() tells the inbox list to refresh (new message sent or read).
const ChatRoom = ({ conversationId, onActivity }) => {
    const user = useSelector(state => state.user)
    const [chat, setchat] = useState(null)          // other person, listing, my role
    const [messages, setmessages] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")
    const [text, settext] = useState("")
    const [sending, setsending] = useState(false)
    const bottomRef = useRef(null)

    const authHeader = { headers: { Authorization: `Bearer ${cookies.get("token")}` } }

    // Adds a message to the screen, unless it's already there
    // (the sender gets their own message back from Pusher too)
    const addMessage = (newMessage) => {
        setmessages((current) => {
            for (let i = 0; i < current.length; i++) {
                if (current[i]._id == newMessage._id) return current
            }
            return current.concat([newMessage])
        })
    }

    const loadChat = async (showSpinner) => {
        if (showSpinner) setloading(true)
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/conversations/${conversationId}`, authHeader)
            const data = response.data.data
            setchat({ myRole: data.myRole, other: data.other, listing: data.listing })
            setmessages(data.messages)
            seterror("")
            if (onActivity) onActivity() // the API marked them as read
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load this chat")
        }
        if (showSpinner) setloading(false)
    }

    // Load the chat, then listen for new messages
    useEffect(() => {
        settext("")
        loadChat(true)

        const pusher = getPusher()
        let channel = null
        const channelName = `private-conversation-${conversationId}`

        const onNewMessage = async (newMessage) => {
            addMessage(newMessage)
            // It's from the other person and I'm looking at it, so mark it read
            if (String(newMessage.sender) != String(user.id)) {
                try {
                    await axios.post(`${import.meta.env.VITE_BASE_URL}/conversations/${conversationId}/read`, {}, authHeader)
                    if (onActivity) onActivity()
                } catch (error) {
                    console.log(error);
                }
            }
        }

        if (pusher) {
            channel = pusher.subscribe(channelName)
            channel.bind("new-message", onNewMessage)
        }

        // BACKUP: if Pusher isn't connected (no keys, or blocked on this network),
        // check for new messages every 10 seconds instead
        const timer = setInterval(() => {
            const connected = pusher && pusher.connection.state == "connected"
            if (!connected) {
                loadChat(false)
            }
        }, 10000)

        // Leaving this chat: stop listening
        return () => {
            clearInterval(timer)
            if (pusher && channel) {
                channel.unbind("new-message", onNewMessage)
                pusher.unsubscribe(channelName)
            }
        }
    }, [conversationId])

    // Scroll to the newest message
    useEffect(() => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" })
        }
    }, [messages])

    const send = async (e) => {
        if (e) e.preventDefault()
        if (!text.trim() || sending) return
        setsending(true)
        seterror("")
        try {
            let response = await axios.post(`${import.meta.env.VITE_BASE_URL}/conversations/${conversationId}/messages`, { text: text }, authHeader)
            addMessage(response.data.data)
            settext("")
            if (onActivity) onActivity()
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not send, try again")
        }
        setsending(false)
    }

    // Enter sends, Shift+Enter makes a new line
    const handleKeyDown = (e) => {
        if (e.key == "Enter" && !e.shiftKey) {
            e.preventDefault()
            send()
        }
    }

    if (loading) {
        return <div className="ia-chat d-flex align-items-center justify-content-center"><div className="spinner-border text-success"></div></div>
    }
    if (!chat) {
        return <div className="ia-chat p-4"><div className="alert alert-danger">{error}</div></div>
    }

    const other = chat.other
    const listing = chat.listing

    return (
        <div className="ia-chat">
            {/* ===== TOP: who and which home ===== */}
            <div className="ia-chat-head">
                <Link to="/messages" className="btn btn-sm btn-light d-lg-none me-1" aria-label="Back to inbox">
                    <i className="bi bi-arrow-left"></i>
                </Link>
                {other.photo ? (
                    <img src={smallPhoto(other.photo, PHOTO_SIZE.avatar)} alt="" className="ia-avatar" />
                ) : (
                    <span className="ia-step-icon ia-avatar">{other.firstname[0]}</span>
                )}
                <div className="flex-grow-1 min-w-0">
                    <div className="fw-semibold">
                        {other.firstname} {other.lastname}
                        {chat.myRole == "renter" && other.verified && <i className="bi bi-patch-check-fill ia-doc-done ms-1" title="Verified landlord"></i>}
                    </div>
                    <div className="small text-secondary">{chat.myRole == "renter" ? "Landlord" : "Renter"}</div>
                </div>
                {other.phone && (
                    <a href={`tel:${other.phone}`} className="btn btn-sm btn-outline-primary">
                        <i className="bi bi-telephone me-1"></i><span className="d-none d-sm-inline">{other.phone}</span>
                    </a>
                )}
            </div>

            {/* THE HOME THIS CHAT IS ABOUT */}
            {listing && (
                <div className="ia-chat-listing">
                    {listing.cover && <img src={smallPhoto(listing.cover, PHOTO_SIZE.thumb)} alt="" />}
                    <div className="flex-grow-1 min-w-0">
                        <Link to={`/listings/${listing.id}`} className="fw-semibold text-decoration-none d-block text-truncate">{listing.title}</Link>
                        <div className="small">
                            <span className="ia-price">{formatNaira(listing.rent)}</span><span className="text-secondary"> {perPeriod(listing.rentPeriod)}</span>
                            {listing.rented && <span className="badge text-bg-dark ms-2">Rented out</span>}
                            {!listing.available && !listing.rented && <span className="badge text-bg-secondary ms-2">No longer listed</span>}
                        </div>
                        {/* The full address is shared now that they're talking */}
                        {listing.address && (
                            <div className="small text-secondary text-truncate">
                                <i className="bi bi-geo-alt me-1"></i>{listing.address}, {listing.area}, {listing.state}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ===== MESSAGES ===== */}
            <div className="ia-chat-body">
                {messages.length == 0 && <div className="text-center text-secondary small py-4">No messages yet. Say hello!</div>}
                {messages.map((message) => {
                    const mine = String(message.sender) == String(user.id)
                    return (
                        <div key={message._id} className={`ia-bubble-row ${mine ? "mine" : ""}`}>
                            <div className={`ia-bubble ${mine ? "mine" : ""}`}>
                                <div style={{ whiteSpace: "pre-line" }}>{message.text}</div>
                                <div className="ia-bubble-time">{messageTime(message.createdAt)}</div>
                            </div>
                        </div>
                    )
                })}
                <div ref={bottomRef}></div>
            </div>

            {/* ===== TYPE A MESSAGE ===== */}
            <form className="ia-chat-input" onSubmit={send}>
                {error && <div className="small text-danger w-100 mb-1">{error}</div>}
                {!user.emailVerified ? (
                    <div className="small text-secondary w-100">Confirm your email to send messages.</div>
                ) : (
                    <>
                        <textarea
                            className="form-control"
                            rows="1"
                            placeholder="Type a message"
                            maxLength={2000}
                            value={text}
                            onChange={(e) => settext(e.target.value)}
                            onKeyDown={handleKeyDown}
                        ></textarea>
                        <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()} aria-label="Send">
                            <i className="bi bi-send-fill"></i>
                        </button>
                    </>
                )}
            </form>
        </div>
    )
}

export default ChatRoom
