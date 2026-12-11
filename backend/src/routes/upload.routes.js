// In backend/: npm install multer
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const multer = require("multer");

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// Creates uploads/images and uploads/videos
for (const folder of ["images", "videos"]) {
  fs.mkdirSync(path.join(UPLOAD_DIR, folder), { recursive: true });
}

const folderFor = (mimetype) =>
  mimetype.startsWith("video/") ? "videos" : "images";

// The saved extension comes from this list, never from the user's filename.
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) =>
      cb(null, path.join(UPLOAD_DIR, folderFor(file.mimetype))),
    filename: (req, file, cb) =>
      cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype]),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXTENSIONS[file.mimetype]
      ? cb(null, true)
      : cb(new Error("Unsupported file type")),
});

const router = express.Router();

router.post("/", (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "No file received" });

    const base =
      process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
    res
      .status(201)
      .json({
        url: `${base}/uploads/${folderFor(req.file.mimetype)}/${req.file.filename}`,
      });
  });
});

module.exports = { uploadRouter: router, UPLOAD_DIR };
