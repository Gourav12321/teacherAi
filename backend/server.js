import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import chatRoutes from "./routes/chatRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import authRoutes from "./routes/authRoutes.js";

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Resolve paths for static assets
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/profile", profileRoutes);

// Ping Route for Health check
app.get("/ping", (req, res) => {
  res.json({ message: "Teacher AI Backend is running smoothly." });
});

// Serve frontend static assets in production
app.use(express.static(path.join(__dirname, "../frontend/dist")));

// Client history routing fallback (React Router support)
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.stack);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`  Personal AI Teacher Server running on Port ${PORT}`);
    console.log(`  Ollama Connection: ${process.env.OLLAMA_URL || "http://localhost:11434"}`);
    console.log(`  ChromaDB Connection: ${process.env.CHROMADB_URL || "http://localhost:8000"}`);
    console.log(`==================================================`);
  });
}

export default app;
