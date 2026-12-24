import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import cors from "cors";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import { Document, DocumentChunk } from "./models/Document.js";
import { embedAndStoreChunks } from "./services/embeddingService.js";
import { answerQuestion } from "./services/chatService.js";
import { compare, extractText, methods } from "./services/compareService.js";
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "https://frontend-rosy-beta-9nj620p050.vercel.app",
  "https://frontend-oeuuwknpi-parul-agrawals-projects-c7df4bca.vercel.app",
  // add your production domain from Vercel → Domains here
];
const app = express();
app.use(cors({ origin: allowedOrigins })); // no trailing slash
app.use(express.json());

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${path.basename(file.originalname)}`)
  }),
  fileFilter: (req, file, cb) => cb(null, file.mimetype === "application/pdf")
});

app.post("/api/compare", upload.single("document"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Upload a PDF" });
  try {
    res.json({ fileId: req.file.filename, results: await compare(req.file.path) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/ingest", async (req, res) => {
  const { fileId, method } = req.body ?? {};
  if (!fileId || !Object.hasOwn(methods, method)) {
    return res.status(400).json({ error: "Invalid request" });
  }
  let doc;
  try {
    const name = path.basename(fileId);
    const text = await extractText(path.join(uploadDir, name));
    const chunks = (await methods[method].splitText(text)).filter(c => c.trim());
    doc = await Document.create({ filename: name, content: chunks.join("\n") });
    await embedAndStoreChunks(doc._id, chunks);
    await waitUntilSearchable(doc._id);
    res.json({ documentId: doc._id });
  } catch (err) {
    console.error(err);
    if (doc) {
      await DocumentChunk.deleteMany({ documentId: doc._id }).catch(console.error);
      await doc.deleteOne().catch(console.error);
    }
    res.status(500).json({ error: err.message });
  }
});

// Atlas indexes new chunks after a short delay
async function waitUntilSearchable(documentId) {
  const first = await DocumentChunk.findOne({ documentId }).lean();
  for (let i = 0; i < 30; i++) {
    const hits = await DocumentChunk.aggregate([
      { $vectorSearch: { index: "vector_index", path: "embedding", queryVector: first.embedding,
          numCandidates: 10, limit: 1, filter: { documentId } } }
    ]);
    if (hits.length) return;
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error("Chunks are not searchable. Check that vector_index is Ready.");
}

app.post("/api/chat", async (req, res) => {
  const { question, documentId } = req.body ?? {};
  if (!question?.trim() || !mongoose.isValidObjectId(documentId)) {
    return res.status(400).json({ error: "question and documentId are required" });
  }
  try {
    res.json(await answerQuestion(question, documentId));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to answer" });
  }
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "PDF must be 5 MB or smaller." });
  }
  next(err);
});

await mongoose.connect(process.env.MONGODB_URI);
app.listen(5000, () => console.log("Server is running on port 5000"));
