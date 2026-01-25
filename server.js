require("dotenv").config({ path: "./backend/.env" });
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const admin = require("firebase-admin");
const connectDB = require("./backend/config/db");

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

const app = express();
connectDB();

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
};
app.use(cors(corsOptions));
app.use(express.json());
// Static uploads folder (only for local storage)
if ((process.env.STORAGE_TYPE || 'local') === 'local') {
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));
}

// app.use("/api/auth", require("./backend/routes/auth")); // Removed - using Firebase-only auth
app.use("/api/users", require("./backend/routes/users"));
app.use("/api/photos", require("./backend/routes/photos"));
app.use("/api/config", require("./backend/routes/config"));
app.use("/api/albums", require("./backend/routes/albums"));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
    version: process.env.npm_package_version || "1.0.0"
  });
});

app.use(express.static(path.join(__dirname, "frontend", "build")));
// Express 5 with path-to-regexp >=8 rejects the bare "*" pattern.
// Use a catch-all path to serve the React build for any unknown route.
app.get("/*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "build", "index.html"));
});

// Respect BACKEND_PORT for consistency with the frontend dev proxy. Fall back
// to PORT and then 5000.
const PORT = process.env.BACKEND_PORT || process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
