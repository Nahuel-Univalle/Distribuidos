const admin = require("firebase-admin");
const path = require("path");

const serviceAccountPath = path.join(__dirname, "../../credentials/firebase-admin.json");
const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

module.exports = { db };
