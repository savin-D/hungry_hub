const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else {
      const error = new Error("Only image files allowed");
      error.status = 400;
      cb(error);
    }
  },
});

module.exports = upload;