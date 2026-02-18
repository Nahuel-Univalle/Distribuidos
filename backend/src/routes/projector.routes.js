const router = require("express").Router();
const { getProjectorPage, getProjectorJson } = require("../controllers/projector.controller");

router.get("/p/:code", getProjectorPage);
router.get("/api/projectors/:code", getProjectorJson);

module.exports = router;
