const router = require("express").Router();

const uploader = require("../middlewares/cloudinary.config.js");
const { verifyToken } = require("../middlewares/auth.middlewares");

// POST "/api/upload" => sends one photo to Cloudinary and gives back its link
// only logged in users can upload, like adding a place
// "image" must be the same name the frontend uses in the FormData
router.post("/", verifyToken, uploader.single("image"), (req, res, next) => {
  if (!req.file) {
    res.status(400).json({ message: "There was a problem uploading the photo. Check the format and size." });
    return;
  }

  // req.file.path is the link of the photo in Cloudinary
  res.json({ imageUrl: req.file.path });
});

module.exports = router;
