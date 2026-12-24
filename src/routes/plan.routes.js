const { Router } = require("express");
const {
  createPlan,
  getPlans,
  updatePlan,
  togglePlanStatus,
} = require("../controllers/plan.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = Router();

// All plan routes require admin auth
router.use(verifyJWT);

router.route("/").post(createPlan).get(getPlans);
router.route("/:id").patch(updatePlan);
router.route("/:id/toggle").patch(togglePlanStatus);

module.exports = router;