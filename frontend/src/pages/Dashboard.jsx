import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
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
    <>
      <h1>My roadmaps</h1>
      <div className="row">
        {[["mine", "Created"], ["saved", "Saved"]].map(([key, label]) => (
          <button key={key} className={tab === key ? "" : "ghost"} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {error ? <p className="error">{error}</p> : <RoadmapList items={data[tab]} empty={tab === "mine" ? "Nothing yet. Use Create to make your first one." : "Roadmaps you save appear here."} />}
    </>
  );
}
