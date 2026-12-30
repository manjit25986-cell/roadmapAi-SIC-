import express from "express";
import cors from "cors";
import "dotenv/config";
import { requireAuth } from "./middlewares/auth.middleware.js";
import aiRoutes from "./routes/ai.routes.js";

const app = express();


app.use(cors({ origin: "http://localhost:5173" }));

app.use(express.json());

app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
    res.send("Roadmap API is running!");
});
app.get("/api/me", requireAuth, (req, res) => {
  res.json({ user: res.locals.user });
});


app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
});