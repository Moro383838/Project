const multer = require("multer");
const path = require("path");

const photoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../images"));
  },
  filename: function (req, file, cb) {
    if (file) {
      cb(null, new Date().toISOString().replace(/:/g, "-") + file.originalname);
    } else {
      cb(null, false);
    }
  },
});
const photoupload = multer({
  storage: photoStorage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith("image")) cb(null, true);
    else {
      cb({ message: "Unsupported file format" }, false);
    }
  },
  limits: { fileSize: 1024 * 1024 * 10 }, // Increased to 10MB
});
const propertyPhotoUpload = photoupload.fields([
  { name: "image", maxCount: 1 },
  { name: "tourImages", maxCount: 10 }, // Increased from 5 to 10
]);

module.exports = { photoupload, propertyPhotoUpload };