require("dotenv").config();
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const connectDB = require("./config/db");
const { getFirebaseConfig, isSetupCompleted } = require("./services/configService");
const { StorageService } = require("./services/storage/StorageService");

const path = require("path");
const fs = require("fs");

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

// Admin user creation removed - using Firebase authentication only

const app = express();
const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
};
app.use(cors(corsOptions));
app.use(express.json());

// Health check routes
app.get("/health", (req, res) => {
  res.json({ 
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Detailed health check for debugging
app.get("/api/health/detailed", async (req, res) => {
  const mongoose = require('mongoose');
  const health = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: require('../package.json').version || '1.0.0',
    services: {
      database: {
        status: "unknown",
        message: ""
      },
      firebase: {
        status: "unknown",
        message: ""
      },
      storage: {
        type: process.env.STORAGE_TYPE || 'local',
        status: "ok"
      }
    },
    setup: {
      completed: false,
      configExists: false
    }
  };

  // Check MongoDB connection
  try {
    if (mongoose.connection.readyState === 1) {
      health.services.database.status = "connected";
      health.services.database.message = "MongoDB connected successfully";
    } else {
      health.services.database.status = "disconnected";
      health.services.database.message = "MongoDB not connected";
      health.status = "degraded";
    }
  } catch (error) {
    health.services.database.status = "error";
    health.services.database.message = error.message;
    health.status = "degraded";
  }

  // Check Firebase initialization
  try {
    if (admin.apps.length > 0) {
      health.services.firebase.status = "initialized";
      health.services.firebase.message = "Firebase Admin SDK initialized";
    } else {
      health.services.firebase.status = "not_initialized";
      health.services.firebase.message = "Firebase not initialized. Setup required.";
      health.status = "degraded";
    }
  } catch (error) {
    health.services.firebase.status = "error";
    health.services.firebase.message = error.message;
    health.status = "degraded";
  }

  // Check setup status
  try {
    const { isSetupCompleted } = require('./services/configService');
    health.setup.completed = isSetupCompleted();
    
    const fs = require('fs');
    const path = require('path');
    const configDir = process.env.CONFIG_DIR || path.join(__dirname, '..', 'config');
    const configFile = path.join(configDir, 'homevault.json');
    health.setup.configExists = fs.existsSync(configFile);
  } catch (error) {
    health.setup.error = error.message;
  }

  res.json(health);
});

// Config routes (must be before setupCheck middleware)
app.use("/api/config", require("./routes/config"));

// Setup check middleware - blocks routes if setup not completed
// This goes AFTER config routes so config API is accessible during setup
const { requireSetup } = require("./middleware/setupCheck");
app.use(requireSetup);

// Static uploads folder (only for local storage)
if ((process.env.STORAGE_TYPE || 'local') === 'local') {
  app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));
}

// Routes
// app.use("/api/auth", require("./routes/auth")); // Removed - using Firebase-only auth
app.use("/api/users", require("./routes/users"));
app.use("/api/photos", require("./routes/photos"));
app.use("/api/albums", require("./routes/albums"));

// Start the server
// Allow BACKEND_PORT to override PORT so the frontend proxy can be configured
// independently. Default to 5000 if neither is set.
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
