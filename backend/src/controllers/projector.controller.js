const fs = require("fs");
const path = require("path");
const { db } = require("../services/firestore");

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderTemplate(html, data) {
  return html
    .replaceAll("{{name}}", esc(data.name))
    .replaceAll("{{code}}", esc(data.code))
    .replaceAll("{{status}}", esc(data.status))
    .replaceAll("{{campus}}", esc(data.location?.campus))
    .replaceAll("{{building}}", esc(data.location?.building))
    .replaceAll("{{room}}", esc(data.location?.room))
    .replaceAll("{{specs}}", esc(data.specsText))
    .replaceAll("{{nearby}}", data.nearbyHtml || "<p>No aplica</p>");
}

async function findNearbyAvailable(projector) {
  const { campus, building, room } = projector.location || {};
  if (!campus) return [];

  // 1) misma aula
  if (building && room) {
    const snap = await db.collection("projectors")
      .where("location.campus", "==", campus)
      .where("location.building", "==", building)
      .where("location.room", "==", room)
      .where("status", "==", "available")
      .limit(5)
      .get();

    if (!snap.empty) return snap.docs.map(d => d.data());
  }

  // 2) mismo edificio
  if (building) {
    const snap = await db.collection("projectors")
      .where("location.campus", "==", campus)
      .where("location.building", "==", building)
      .where("status", "==", "available")
      .limit(5)
      .get();

    if (!snap.empty) return snap.docs.map(d => d.data());
  }

  // 3) misma sede
  const snap = await db.collection("projectors")
    .where("location.campus", "==", campus)
    .where("status", "==", "available")
    .limit(5)
    .get();

  if (!snap.empty) return snap.docs.map(d => d.data());
  return [];
}

exports.getProjectorJson = async (req, res) => {
  try {
    const code = req.params.code;
    const doc = await db.collection("projectors").doc(code).get();
    if (!doc.exists) return res.status(404).json({ ok: false, message: "No existe" });
    return res.json({ ok: true, data: doc.data() });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message });
  }
};

exports.getProjectorPage = async (req, res) => {
  try {
    const code = req.params.code;

    const doc = await db.collection("projectors").doc(code).get();
    if (!doc.exists) return res.status(404).send("❌ Proyector no encontrado");

    const projector = doc.data();

    const templatePath = path.join(__dirname, "../views/projector.html");
    const template = fs.readFileSync(templatePath, "utf8");

    const specsText = projector.specs
      ? Object.entries(projector.specs).map(([k, v]) => `${k}: ${v}`).join(" | ")
      : "";

    let nearbyHtml = "<p>No aplica</p>";
    const notAvailable = ["maintenance", "unavailable"].includes(projector.status);

    if (notAvailable) {
      const nearby = await findNearbyAvailable(projector);
      if (nearby.length === 0) {
        nearbyHtml = "<p>No hay proyectores disponibles cercanos.</p>";
      } else {
        nearbyHtml = `
          <ul>
            ${nearby.map(p => `
              <li>
                <b>${esc(p.name)}</b> (${esc(p.code)}) — ${esc(p.location?.building)} / ${esc(p.location?.room)}
              </li>
            `).join("")}
          </ul>
        `;
      }
    }

    const html = renderTemplate(template, {
      ...projector,
      specsText,
      nearbyHtml,
    });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(html);
  } catch (e) {
    return res.status(500).send("❌ Error: " + esc(e.message));
  }
};
