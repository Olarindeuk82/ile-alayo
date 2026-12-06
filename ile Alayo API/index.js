// Custom DNS only on your own machine, not on Vercel
if (!process.env.VERCEL) {
    require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
}

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const connectDB = require("./db");
dotenv.config();

const app = express();

// Vercel sits in front of our app, this lets rate limiting see the real user IP
app.set("trust proxy", 1);

app.use(helmet());
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.json({ limit: "10mb" }));

// Only our React app is allowed to call this API
app.use(cors({
    origin: process.env.CLIENT_URL
}));

// Connect to the database before any route runs
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error("DB connection failed:", err);
        res.status(500).json({ message: "Database connection failed" });
    }
});

const UserRoutes = require("./routes/user.routes");
const PusherRoutes = require("./routes/pusher.routes");
const CronRoutes = require("./routes/cron.routes");
const LandlordRoutes = require("./routes/landlord.routes");
const AdminRoutes = require("./routes/admin.routes");
const ListingRoutes = require("./routes/listing.routes");
const FavouriteRoutes = require("./routes/favourite.routes");
const ChatRoutes = require("./routes/chat.routes");

app.use("/api/v1/", UserRoutes);
app.use("/api/v1/pusher", PusherRoutes);
app.use("/api/v1/cron", CronRoutes);
app.use("/api/v1/landlord", LandlordRoutes);
app.use("/api/v1/admin", AdminRoutes);
app.use("/api/v1/listings", ListingRoutes);
app.use("/api/v1/favourites", FavouriteRoutes);
app.use("/api/v1/conversations", ChatRoutes);

app.get("/", (request, response) => {
    response.send("Ilé Aláyọ̀ API working fine");
})

// Any route that doesn't exist
app.use((req, res) => {
    res.status(404).send({
        message: "Route not found"
    })
})

// Only start a server locally; Vercel uses the export below
if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
}

module.exports = app;
