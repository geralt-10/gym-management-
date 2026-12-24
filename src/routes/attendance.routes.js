const { Router } = require("express");
const {
  checkInMember,
  checkOutMember,
  getAttendanceLogs,
} = require("../controllers/attendance.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = Router();

router.use(verifyJWT);

router.post("/check-in", checkInMember);
router.patch("/:id/check-out", checkOutMember);
router.get("/", getAttendanceLogs);

module.exports = router;