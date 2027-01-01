import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/error.middleware.js";
import router from "./routes/index.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://roadmap-ai-sic-87nw.vercel.app",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/api", (_req, res) => res.send("Roadmap API is running!"));
app.use("/api", router);
app.use(errorHandler);

// Vercel uses the exported app; listen only when running locally
if (!process.env.VERCEL) {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

export default app;