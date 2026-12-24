const { Router } = require("express");
const {
  getDashboardSummary,
  exportMembersCsv,
} = require("../controllers/report.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = Router();

router.use(verifyJWT);

router.get("/summary", getDashboardSummary);
router.get("/members.csv", exportMembersCsv);

module.exports = router;