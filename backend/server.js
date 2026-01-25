require("dotenv").config();
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const connectDB = require("./config/db");


const path = require("path");
const fs = require("fs");

// Initialize Firebase Admin SDK
let serviceAccount;
const dockerSecretPath = '/run/secrets/firebase_service_account';

if (fs.existsSync(dockerSecretPath)) {
  // Production: Read from Docker secret
  serviceAccount = JSON.parse(fs.readFileSync(dockerSecretPath, "utf8"));
  console.log("Firebase credentials loaded from Docker secret");
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH) {
  // Development: Read from file path
  serviceAccount = JSON.parse(
    fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH, "utf8")
  );
  console.log("Firebase credentials loaded from file path");
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
  // Alternative: Read from inline JSON environment variable
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
  console.log("Firebase credentials loaded from environment variable");
} else {
  throw new Error("Firebase credentials not configured. Set either FIREBASE_SERVICE_ACCOUNT_KEY_PATH, FIREBASE_SERVICE_ACCOUNT_KEY, or mount Docker secret at /run/secrets/firebase_service_account");
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Connect to MongoDB
connectDB();

// Admin user creation removed - using Firebase authentication only

const app = express();
const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
};
app.use(cors(corsOptions));
app.use(express.json());

// Health check route
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Static uploads folder (only for local storage)
if ((process.env.STORAGE_TYPE || 'local') === 'local') {
  app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));
}

// Routes
// app.use("/api/auth", require("./routes/auth")); // Removed - using Firebase-only auth
app.use("/api/users", require("./routes/users"));
app.use("/api/photos", require("./routes/photos"));
app.use("/api/config", require("./routes/config"));
app.use("/api/albums", require("./routes/albums"));

// Start the server
// Allow BACKEND_PORT to override PORT so the frontend proxy can be configured
// independently. Default to 5000 if neither is set.
const PORT = process.env.BACKEND_PORT || process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
// trigger redeploy
