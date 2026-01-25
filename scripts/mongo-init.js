// MongoDB Initialization Script
// This script runs when MongoDB starts for the first time

// Create collections with validation
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["firebaseUid", "email"],
      properties: {
        _id: { bsonType: "objectId" },
        firebaseUid: { 
          bsonType: "string",
          description: "Firebase UID - unique identifier from Firebase Auth"
        },
        email: { 
          bsonType: "string",
          description: "User email address"
        },
        displayName: { 
          bsonType: "string",
          description: "User display name"
        },
        photoURL: { 
          bsonType: "string",
          description: "User profile photo URL"
        },
        provider: {
          bsonType: "string",
          description: "Authentication provider (google, facebook, twitter, password, etc)",
          enum: ["google", "facebook", "twitter", "password", "github"]
        },
        createdAt: { 
          bsonType: "date",
          description: "Account creation timestamp"
        },
        lastLogin: { 
          bsonType: "date",
          description: "Last login timestamp"
        },
        updatedAt: { 
          bsonType: "date",
          description: "Last update timestamp"
        }
      }
    }
  }
});

db.createCollection("photos", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId", "filename"],
      properties: {
        _id: { bsonType: "objectId" },
        userId: { 
          bsonType: "objectId",
          description: "Reference to user who owns the photo"
        },
        filename: { 
          bsonType: "string",
          description: "Unique filename for the photo"
        },
        originalName: { 
          bsonType: "string",
          description: "Original uploaded filename"
        },
        mimeType: { 
          bsonType: "string",
          description: "MIME type of the photo (image/jpeg, etc)"
        },
        size: { 
          bsonType: "long",
          description: "File size in bytes"
        },
        uploadedAt: { 
          bsonType: "date",
          description: "Upload timestamp"
        },
        isFavorite: { 
          bsonType: "bool",
          description: "Whether photo is favorited"
        },
        isInTrash: { 
          bsonType: "bool",
          description: "Whether photo is in trash"
        },
        albums: {
          bsonType: "array",
          items: {
            bsonType: "objectId"
          },
          description: "Array of album IDs this photo belongs to"
        }
      }
    }
  }
});

db.createCollection("albums", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userId", "name"],
      properties: {
        _id: { bsonType: "objectId" },
        userId: { 
          bsonType: "objectId",
          description: "Reference to user who owns the album"
        },
        name: { 
          bsonType: "string",
          description: "Album name"
        },
        description: { 
          bsonType: "string",
          description: "Album description"
        },
        photos: {
          bsonType: "array",
          items: {
            bsonType: "objectId"
          },
          description: "Array of photo IDs in this album"
        },
        createdAt: { 
          bsonType: "date",
          description: "Album creation timestamp"
        },
        updatedAt: { 
          bsonType: "date",
          description: "Last update timestamp"
        }
      }
    }
  }
});

db.createCollection("shares", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["photoId", "sharedWith"],
      properties: {
        _id: { bsonType: "objectId" },
        photoId: { 
          bsonType: "objectId",
          description: "Reference to the shared photo"
        },
        ownerId: { 
          bsonType: "objectId",
          description: "ID of the user sharing the photo"
        },
        sharedWith: { 
          bsonType: "string",
          description: "Email address of the person the photo is shared with"
        },
        sharedAt: { 
          bsonType: "date",
          description: "Share timestamp"
        }
      }
    }
  }
});

// Create indexes for better query performance
db.users.createIndex({ firebaseUid: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ createdAt: -1 });
db.users.createIndex({ lastLogin: -1 });

db.photos.createIndex({ userId: 1 });
db.photos.createIndex({ userId: 1, uploadedAt: -1 });
db.photos.createIndex({ userId: 1, isFavorite: 1 });
db.photos.createIndex({ userId: 1, isInTrash: 1 });
db.photos.createIndex({ filename: 1 }, { unique: true });
db.photos.createIndex({ albums: 1 });

db.albums.createIndex({ userId: 1 });
db.albums.createIndex({ userId: 1, createdAt: -1 });

db.shares.createIndex({ photoId: 1 });
db.shares.createIndex({ ownerId: 1 });
db.shares.createIndex({ sharedWith: 1 });
db.shares.createIndex({ sharedAt: -1 });

print("MongoDB initialization completed successfully!");
print("Collections created: users, photos, albums, shares");
print("Indexes created for optimal performance");
