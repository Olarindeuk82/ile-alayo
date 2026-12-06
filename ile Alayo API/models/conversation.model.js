const mongoose = require("mongoose");

// One conversation per renter per listing
const ConversationSchema = new mongoose.Schema({
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "listing", required: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    landlord: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },

    lastMessageAt: { type: Date, default: Date.now },
    lastMessageText: { type: String },

    // How many messages each person hasn't read yet
    renterUnread: { type: Number, default: 0 },
    landlordUnread: { type: Number, default: 0 },

    // We email at most once every 30 minutes per conversation
    renterLastEmailAt: { type: Date },
    landlordLastEmailAt: { type: Date }

}, { timestamps: true })

ConversationSchema.index({ listing: 1, renter: 1 }, { unique: true })

const ConversationModel = mongoose.models.conversation || mongoose.model("conversation", ConversationSchema);

module.exports = ConversationModel;
