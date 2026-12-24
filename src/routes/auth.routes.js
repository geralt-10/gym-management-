const express = require("express");
const { registerAdmin, loginAdmin, getMe } = require("../controllers/auth.controller");
const verifyJWT = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/register", registerAdmin);
router.post("/login", loginAdmin);
router.get("/me", verifyJWT, getMe);

module.exports = router;