const admin = require("firebase-admin");

module.exports = async function (req, res, next) {
  const token = req.header("Authorization")?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ msg: "No token provided" });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture,
      firebase: decodedToken.firebase,
    };
    next();
  } catch (err) {
    console.error("Firebase token verification error:", err);
    res.status(401).json({ msg: "Invalid token" });
  }
};
