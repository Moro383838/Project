const express = require("express");
const {
  getAllUsers,
  UpdateUserCtrl,
  getUserById,
  deleteUser,
  profilePhotoUploadCtrl,
  getAllAgents,
  getAgentById,
  getProfile,
  getFavorites,
  addToFavorites,
  removeFromFavorites,
  getAgentProfileCtrl,
} = require("../controllers/userController");
const router = express.Router();
const {
  verifyTokenAndAuthorization,
  verifyTokenAndAdmin,
  verifyToken,
} = require("../middleware/verifyToken");
const { photoupload } = require("../middleware/photoupload");

// CORS headers are handled by main server middleware

// /api/users/profile - الحصول على الملف الشخصي للمستخدم الحالي
router.get("/profile", verifyToken, getProfile);

// /api/users/favorites - الحصول على المفضلة
router.get("/favorites", verifyToken, getFavorites);

// /api/users/favorites/:propertyId - إضافة/إزالة من المفضلة
router.post("/favorites/:propertyId", verifyToken, addToFavorites);
router.delete("/favorites/:propertyId", verifyToken, removeFromFavorites);

// /api/users/agents
router.get("/agents", getAllAgents);
// /api/users/agent/:id/profile - Get full public profile for an agent
router.get("/agent/:id/profile", getAgentProfileCtrl);
// /api/users/agents/:id
router.get("/agents/:id", getAgentById);

// /api/users
router.get("/", verifyTokenAndAdmin, getAllUsers);

// /api/users/:id
router
  .route("/:id")
  .put(verifyTokenAndAuthorization, UpdateUserCtrl)
  .get(verifyTokenAndAdmin, getUserById)
  .delete(verifyTokenAndAuthorization, deleteUser);

router
  .route("/profile/profile-photo-upload")
  .post(verifyToken, photoupload.single("image"), profilePhotoUploadCtrl);

module.exports = router;
