import fs from "node:fs";
import path from "node:path";
import multer from "multer";

const uploadDirectory = path.resolve("uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}${extension}`;
    callback(null, uniqueName);
  },
});

export const productMediaUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const isImage = file.mimetype.startsWith("image/");
    const isVideo = file.mimetype.startsWith("video/");
    if (!isImage && !isVideo) {
      return callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "media"));
    }
    callback(null, true);
  },
}).single("media");

export const uploadProductMedia = (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "Choose an image or video file" });
  }

  const type = req.file.mimetype.startsWith("video/") ? "video" : "image";
  const url = `${req.protocol}://${req.get("host")}/uploads/${encodeURIComponent(req.file.filename)}`;
  return res.status(201).json({ success: true, media: { type, url } });
};
