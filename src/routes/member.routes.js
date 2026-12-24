const { Router } = require("express");
const {
  createMember,
  getMembers,
  getMemberById,
  updateMember,
  deleteMember,
  getExpiringMembers,
} = require("../controllers/member.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = Router();

router.use(verifyJWT);

router.get("/expiring", getExpiringMembers);
router.route("/").post(createMember).get(getMembers);
router
  .route("/:id")
  .get(getMemberById)
  .patch(updateMember)
  .delete(deleteMember);

module.exports = router;