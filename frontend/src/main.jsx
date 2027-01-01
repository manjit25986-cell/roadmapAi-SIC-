import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { MotionConfig } from "motion/react";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "@xyflow/react/dist/style.css";
import "./lib/install.js";
import "./styles/app.css";

createRoot(document.getElementById("root")).render(
  <BrowserRouter><AuthProvider><MotionConfig reducedMotion="user"><App /></MotionConfig></AuthProvider></BrowserRouter>
);
