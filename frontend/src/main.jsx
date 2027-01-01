import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { MotionConfig } from "motion/react";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "@xyflow/react/dist/style.css";
import "./styles/index.css";
import "./styles/theme.css";
import "./styles/pathly.css";

createRoot(document.getElementById("root")).render(
  <BrowserRouter><AuthProvider><MotionConfig reducedMotion="user"><App /></MotionConfig></AuthProvider></BrowserRouter>
);
