import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/error.middleware.js";
import router from "./routes/index.js";

const app = express();

app.use(cors({ origin: "https://roadmap-ai-sic-8kw8.vercel.app" }));
app.use(express.json());
app.get("/", (_req, res) => res.send("Roadmap API is running!"));
app.use("/api", router);
app.use(errorHandler);

const port = process.env.PORT;
app.listen(port, () => console.log(`Server running on port ${port}`));
