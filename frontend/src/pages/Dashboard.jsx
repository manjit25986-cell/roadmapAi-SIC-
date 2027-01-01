import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import InstallCard from "../components/InstallCard.jsx";
import RoadmapList from "../components/RoadmapList.jsx";
import { api } from "../lib/api.js";

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "saved" ? "saved" : "mine";
  const setTab = (key) => setParams(key === "saved" ? { tab: key } : {});
  const [data, setData] = useState({});
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api("/me/roadmaps"), api("/me/saved")])
      .then(([mine, saved]) => setData({ mine, saved: saved.map((s) => s.roadmap) }))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="dash">
      <header className="page-head">
        <h1 className="page-title">My roadmaps</h1>
        <p className="lede">Ones you made, and ones you saved from Explore.</p>
      </header>
      <InstallCard compact />
      <div className="seg wide" role="group" aria-label="Show">
        {[["mine", "Created"], ["saved", "Saved"]].map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {error
        ? <p className="error" role="alert">{error}</p>
        : <RoadmapList
            items={data[tab]}
            showVisibility={tab === "mine"}
            empty={tab === "mine" ? "You haven’t made a roadmap yet." : "Roadmaps you save will show up here."}
            action={<Link className="button" to={tab === "mine" ? "/generate" : "/explore"}>{tab === "mine" ? "Create your first roadmap" : "Browse Explore"}</Link>}
          />}
    </div>
  );
}
