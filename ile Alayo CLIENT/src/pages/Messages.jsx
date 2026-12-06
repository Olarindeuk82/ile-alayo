import React, { useEffect, useState } from 'react'
import { PHOTO_SIZE, smallPhoto } from '../utils/images'
import axios from 'axios'
import { Link, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Cookies from 'universal-cookie'
import ChatRoom from '../components/ChatRoom'
import { getPusher } from '../utils/pusherClient'
import { timeAgo } from '../utils/constants'

const cookies = new Cookies()

// /messages      -> the inbox (on phones, just the list)
// /messages/:id  -> the inbox with that chat open (on phones, just the chat)
const Messages = () => {
    const { id } = useParams()
    const user = useSelector(state => state.user)
    const [conversations, setconversations] = useState([])
    const [loading, setloading] = useState(true)
    const [error, seterror] = useState("")

    const loadConversations = async () => {
        try {
            let response = await axios.get(`${import.meta.env.VITE_BASE_URL}/conversations`, {
                headers: { Authorization: `Bearer ${cookies.get("token")}` }
            })
            setconversations(response.data.data)
            seterror("")
        } catch (error) {
            console.log(error);
            seterror(error.response?.data?.message || "Could not load your messages")
        }
        setloading(false)
    }

    // Load the inbox, and refresh it whenever someone messages me
    useEffect(() => {
        loadConversations()

        const pusher = getPusher()
        const onInboxUpdate = () => loadConversations()
        let channel = null
        if (pusher) {
            channel = pusher.subscribe(`private-user-${user.id}`)
            channel.bind("inbox-update", onInboxUpdate)
        }

        // BACKUP when Pusher isn't connected: refresh every 20 seconds
        const timer = setInterval(() => {
            const connected = pusher && pusher.connection.state == "connected"
            if (!connected) loadConversations()
        }, 20000)

        return () => {
            clearInterval(timer)
            // Only remove our own listener; the navbar uses the same channel
            if (channel) channel.unbind("inbox-update", onInboxUpdate)
        }
    }, [])

    return (
        <div className="container py-4">
            <h1 className={`h3 mb-3 ${id ? "d-none d-lg-block" : ""}`}>Messages</h1>

            <div className="ia-inbox">
                {/* ===== LEFT: list of chats (hidden on phones while a chat is open) ===== */}
                <div className={`ia-inbox-list ${id ? "d-none d-lg-block" : ""}`}>
                    {error && <div className="alert alert-danger m-2 py-2 small">{error}</div>}
                    {loading && <div className="text-center py-5"><div className="spinner-border text-success"></div></div>}

                    {!loading && conversations.length == 0 && (
                        <div className="p-4 text-center text-secondary">
                            <i className="bi bi-chat-dots fs-2 d-block mb-2"></i>
                            No messages yet.
                            {user.role == "renter" && (
                                <div className="mt-2"><Link to="/listings" className="btn btn-sm btn-primary">Find a home</Link></div>
                            )}
                            {user.role == "landlord" && (
                                <div className="small mt-2">When renters message you about a listing, the chats show up here.</div>
                            )}
                        </div>
                    )}

                    {conversations.map((conversation) => {
                        const other = conversation.other
                        const isOpen = conversation.id == id
                        return (
                            <Link key={conversation.id} to={`/messages/${conversation.id}`} className={`ia-inbox-item ${isOpen ? "active" : ""}`}>
                                {conversation.listing && conversation.listing.cover ? (
                                    <img src={smallPhoto(conversation.listing.cover, PHOTO_SIZE.thumb)} alt="" className="ia-inbox-thumb" />
                                ) : (
                                    <span className="ia-inbox-thumb d-flex align-items-center justify-content-center"><i className="bi bi-house"></i></span>
                                )}
                                <div className="flex-grow-1 min-w-0">
                                    <div className="d-flex justify-content-between gap-2">
                                        <span className={`text-truncate ${conversation.unread > 0 ? "fw-bold" : "fw-semibold"}`}>
                                            {other ? `${other.firstname} ${other.lastname}` : "Deleted user"}
                                        </span>
                                        <span className="small text-secondary flex-shrink-0">{timeAgo(conversation.lastMessageAt)}</span>
                                    </div>
                                    <div className="small text-secondary text-truncate">{conversation.listing ? conversation.listing.title : "Listing removed"}</div>
                                    <div className="d-flex justify-content-between gap-2">
                                        <span className={`small text-truncate ${conversation.unread > 0 ? "text-dark fw-semibold" : "text-secondary"}`}>
                                            {conversation.lastMessageText}
                                        </span>
                                        {conversation.unread > 0 && <span className="badge rounded-pill ia-badge-live">{conversation.unread}</span>}
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>

                {/* ===== RIGHT: the open chat ===== */}
                <div className={`ia-inbox-chat ${id ? "" : "d-none d-lg-flex"}`}>
                    {id ? (
                        // "key" gives each chat a fresh start when you switch between them
                        <ChatRoom key={id} conversationId={id} onActivity={loadConversations} />
                    ) : (
                        <div className="m-auto text-center text-secondary p-4">
                            <i className="bi bi-chat-square-text fs-1 d-block mb-2"></i>
                            Choose a chat on the left.
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default Messages
