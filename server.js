require("dotenv").config({ path: "./backend/.env" });
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const admin = require("firebase-admin");
const connectDB = require("./backend/config/db");
const { getFirebaseConfig, isSetupCompleted } = require("./backend/services/configService");
const { StorageService } = require("./backend/services/storage/StorageService");

// Initialize Firebase Admin SDK
let firebaseInitialized = false;

function initializeFirebase() {
  if (firebaseInitialized) {
    return;
  }

  let serviceAccount;
  const dockerSecretPath = '/run/secrets/firebase_service_account';

  // Try loading from Docker secret (backward compatibility)
  if (fs.existsSync(dockerSecretPath)) {
    serviceAccount = JSON.parse(fs.readFileSync(dockerSecretPath, "utf8"));
    console.log("Firebase credentials loaded from Docker secret");
  }
  // Try loading from environment variables (backward compatibility)
  else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH) {
    serviceAccount = JSON.parse(
      fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH, "utf8")
    );
    console.log("Firebase credentials loaded from file path");
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
    console.log("Firebase credentials loaded from environment variable");
  }
  // Try loading from config service (new system)
  else {
    try {
      const firebaseConfig = getFirebaseConfig();
      if (firebaseConfig.configured && firebaseConfig.serviceAccount) {
        serviceAccount = firebaseConfig.serviceAccount;
        console.log("Firebase credentials loaded from config service");
      } else {
        console.log("Firebase not configured yet. Setup wizard required.");
        return;
      }
    } catch (error) {
      console.log("Firebase not configured yet. Setup wizard required.");
      return;
    }
  }

  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    console.log("Firebase Admin SDK initialized");
  }
}

// Try to initialize Firebase (but don't fail if not configured)
initializeFirebase();

// Connect to MongoDB
connectDB();

const app = express();

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
};
app.use(cors(corsOptions));
app.use(express.json());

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

// Config routes (must be before setupCheck middleware)
app.use("/api/config", require("./backend/routes/config"));

// Setup check middleware - blocks routes if setup not completed
// This goes AFTER config routes so config API is accessible during setup
const { requireSetup } = require("./backend/middleware/setupCheck");
app.use(requireSetup);

// Static uploads folder (only for local storage)
if ((process.env.STORAGE_TYPE || 'local') === 'local') {
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));
}

// Routes
app.use("/api/users", require("./backend/routes/users"));
app.use("/api/photos", require("./backend/routes/photos"));
app.use("/api/albums", require("./backend/routes/albums"));

// Serve static frontend build (production)
app.use(express.static(path.join(__dirname, "frontend", "build")));

// Catch-all route for React SPA
app.get("/*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "build", "index.html"));
});

// Start the server
const PORT = process.env.BACKEND_PORT || process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Graceful shutdown handler
const gracefulShutdown = (signal) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);

  server.close(() => {
    console.log('HTTP server closed');

    // Clean up storage provider (S3 client, etc.)
    StorageService.destroy();

    // Close MongoDB connection
    const mongoose = require('mongoose');
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });

  // Force exit if graceful shutdown takes too long
  setTimeout(() => {
    console.error('Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
