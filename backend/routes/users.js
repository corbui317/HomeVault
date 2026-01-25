const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const User = require("../models/User");

// Get or create user profile on first login
// Uses findOneAndUpdate with upsert to prevent race conditions on concurrent logins
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      {
        $setOnInsert: {
          firebaseUid: req.user.uid,
          email: req.user.email,
          displayName: req.user.name || req.user.email.split('@')[0],
          photoURL: req.user.picture,
          provider: req.user.firebase?.sign_in_provider || 'password',
          createdAt: new Date(),
        },
        $set: {
          lastLogin: new Date(),
        }
      },
      { upsert: true, new: true }
    );

    res.json({
      uid: user.firebaseUid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      provider: user.provider,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).json({ msg: "Error fetching user profile" });
  }
});

// Update user profile
router.put("/me", auth, async (req, res) => {
  try {
    const { displayName, photoURL } = req.body;
    
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }
    
    if (displayName) user.displayName = displayName;
    if (photoURL) user.photoURL = photoURL;
    
    await user.save();
    
    res.json({
      uid: user.firebaseUid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    res.status(500).json({ msg: "Error updating user profile" });
  }
});

module.exports = router;