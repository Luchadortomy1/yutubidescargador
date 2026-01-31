const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { randomUUID } = require("crypto");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 4000;
const YTDLP_BIN = process.env.YTDLP_BIN || "yt-dlp";
const FFMPEG_BIN = process.env.FFMPEG_BIN || null;
const JS_RUNTIME = process.env.JS_RUNTIME || "node"; // fuerza runtime para firmas de YouTube
const REMOTE_COMPONENTS = process.env.REMOTE_COMPONENTS || "ejs:github"; // solver de retos JS
function selectFormat(format, quality) {
  if (format === "mp3") {
    // Control de bitrate VBR (0 alto, 3 medio, 5 bajo)
    if (quality === "high") return "0";
    if (quality === "medium") return "3";
    return "5";
  }

  // MP4 con escalones claros (requiere ffmpeg para 1080+ porque suele venir en DASH)
  if (quality === "high")
    return "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/best[height<=1080][ext=mp4]/best";
  if (quality === "medium")
    return "bv*[height<=720][ext=mp4]+ba[ext=m4a]/best[height<=720][ext=mp4]/best";
  return "bv*[height<=480][ext=mp4]+ba[ext=m4a]/best[height<=480][ext=mp4]/best";
}

app.post("/download", (req, res) => {
  const { url, format = "mp4", quality = "high" } = req.body || {};
  if (!url || typeof url !== "string" || !url.startsWith("http")) {
    return res.status(400).json({ error: "URL inválida" });
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "yt-"));
  const outTemplate = path.join(tmpDir, `out-${randomUUID()}.%(ext)s`);

  const qualitySelector = selectFormat(format, quality);
  const globalArgs = [];
  if (FFMPEG_BIN) {
    globalArgs.push("--ffmpeg-location", FFMPEG_BIN);
  }
  if (JS_RUNTIME) {
    globalArgs.push("--js-runtime", JS_RUNTIME);
  }
  if (REMOTE_COMPONENTS) {
    globalArgs.push("--remote-components", REMOTE_COMPONENTS);
  }
  globalArgs.push("--no-playlist");

  const args =
    format === "mp3"
      ? [
          ...globalArgs,
          "-x",
          "--audio-format",
          "mp3",
          "--audio-quality",
          qualitySelector,
          "-o",
          outTemplate,
          url,
        ]
      : [...globalArgs, "-f", qualitySelector, "-o", outTemplate, url];

  const child = spawn(YTDLP_BIN, args, { stdio: ["ignore", "pipe", "pipe"] });

  child.stderr.on("data", (d) => process.stdout.write(d));
  child.on("error", (err) => {
    console.error(err);
    safeCleanup(tmpDir);
    res.status(500).json({ error: "No se pudo lanzar yt-dlp" });
  });

  child.on("close", (code) => {
    if (code !== 0) {
      safeCleanup(tmpDir);
      return res.status(500).json({ error: "yt-dlp terminó con error", code });
    }

    const files = fs.readdirSync(tmpDir).filter((f) => !f.endsWith(".part")); // evita archivos incompletos
    if (!files.length) {
      safeCleanup(tmpDir);
      return res.status(500).json({ error: "No se generó archivo" });
    }

    const filePath = path.join(tmpDir, files[0]);
    const filename = path.basename(filePath);
    res.download(filePath, filename, (err) => {
      safeCleanup(tmpDir);
      if (err) console.error(err);
    });
  });
});

function safeCleanup(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (e) {
    console.error("No se pudo limpiar temp:", e.message);
  }
}

app.listen(PORT, () => {
  console.log(`yt-dlp server escuchando en http://localhost:${PORT}`);
});
