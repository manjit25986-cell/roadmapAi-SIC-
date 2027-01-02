import "dotenv/config";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { errorHandler } from "./middlewares/error.middleware.js";
import router from "./routes/index.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://roadmap-ai-sic-87nw.vercel.app",
  process.env.CLIENT_URL,
].filter(Boolean);

// behind Vercel's proxy, so the limit applies per visitor
if (process.env.VERCEL) app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/", (_req, res) => res.send("Roadmap API is running!"));
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests. Try again in a few minutes." },
});
app.use("/api", limiter, router);
app.use(errorHandler);

// Vercel uses the exported app; listen only when running locally
if (!process.env.VERCEL) {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

export default app;