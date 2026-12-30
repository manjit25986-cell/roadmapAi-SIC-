import express from "express";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Roadmap API is running!");
});

app.listen(3000, () => {
    console.log("Server running on port 5000");
});