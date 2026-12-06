const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "conversation", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: { type: Date }
}, { timestamps: true })

MessageSchema.index({ conversation: 1, createdAt: -1 })

const MessageModel = mongoose.models.message || mongoose.model("message", MessageSchema);

module.exports = MessageModel;
