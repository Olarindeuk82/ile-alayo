// db.js
const mongoose = require("mongoose");

// On Vercel the same function is reused between requests,
// so we keep the connection in a global variable instead of reconnecting every time.
let cached = global.mongoose || (global.mongoose = { conn: null, promise: null });

async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    }).then((conn) => {
      console.log("Database connected successfully");
      return conn;
    }).catch((err) => {
      cached.promise = null; // allow a retry on the next request
      throw err;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
