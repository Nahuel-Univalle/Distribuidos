require("dotenv").config();
const QRCode = require("qrcode");
const fs = require("fs");

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const codes = ["PRJ-001", "PRJ-002", "PRJ-003"];

(async () => {
  if (!fs.existsSync("qrs")) fs.mkdirSync("qrs");

  for (const code of codes) {
    const url = `${BASE_URL}/p/${code}`;
    await QRCode.toFile(`qrs/${code}.png`, url);
    console.log("✅ QR generado:", url);
  }
})();
