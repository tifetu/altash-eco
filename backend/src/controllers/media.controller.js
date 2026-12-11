import fs from "node:fs";
import path from "node:path";
import multer from "multer";

const uploadsDirectory = path.resolve("uploads");
const imagesDirectory = path.join(uploadsDirectory, "images");
const videosDirectory = path.join(uploadsDirectory, "videos");

fs.mkdirSync(imagesDirectory, { recursive: true });
fs.mkdirSync(videosDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, file, callback) => {
    const destination = file.mimetype.startsWith("video/")
      ? videosDirectory
      : imagesDirectory;
    callback(null, destination);
  },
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
    const allowedImageTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ];
    const allowedVideoTypes = ["video/mp4", "video/webm", "video/quicktime"];
    const isImage = allowedImageTypes.includes(file.mimetype);
    const isVideo = allowedVideoTypes.includes(file.mimetype);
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
  const folder = type === "video" ? "videos" : "images";
  const url = `/uploads/${folder}/${encodeURIComponent(req.file.filename)}`;
  return res.status(201).json({ success: true, media: { type, url } });
};
