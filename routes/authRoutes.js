const router = require("express").Router();
const {
  RegisterCtrl,
  LoginCtrl,
  verifyUserAccountCtrl,
} = require("../controllers/authController");

// CORS headers are handled by main server middleware

router.post("/register", RegisterCtrl);
router.post("/login", LoginCtrl);

// /api/auth/:userId/verify/:token
router.get("/:userId/verify/:token", verifyUserAccountCtrl);
module.exports = router;
