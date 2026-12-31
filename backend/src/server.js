import "dotenv/config";
import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/error.middleware.js";
import router from "./routes/index.js";

const app = express();

app.use(
    cors({
        origin: [
            "http://localhost:5173",
            "https://roadmap-ai-sic-gdly.vercel.app"
        ],
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    })
);
app.use(express.json());
app.get("/", (_req, res) => res.send("Roadmap API is running!"));
app.use("/api", router);
app.use(errorHandler);

const port = process.env.PORT;
app.listen(port, () => console.log(`Server running on port ${port}`));
