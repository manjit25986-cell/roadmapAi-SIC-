import { useLocation } from "react-router";

const COPY = {
  "/explore": ["Explore", "Public roadmaps you can open and save"],
  "/dashboard": ["My roadmaps", "Created by you and saved for later"],
  "/generate": ["Create", "A route from your goal and weekly time"],
  "/settings": ["Settings", "Appearance and account"],
  "/login": ["Account", "Sign in to generate and track progress"],
};

export default function ContextHeader() {
  const { pathname } = useLocation();
  const [title, hint] = pathname.startsWith("/roadmap/")
    ? ["Roadmap", "Map, weekly plan, and progress"]
    : COPY[pathname] ?? ["Not found", "This page is not part of Pathly"];

  return (
    <header className="context">
      <div>
        <p className="context-title">{title}</p>
        <p className="context-hint">{hint}</p>
      </div>
    </header>
  );
}
