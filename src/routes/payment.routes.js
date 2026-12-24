const { Router } = require("express");
const {
  createPayment,
  getPayments,
} = require("../controllers/payment.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = Router();

router.use(verifyJWT);

router.route("/").post(createPayment).get(getPayments);

module.exports = router;