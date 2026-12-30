import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from "firebase/auth";
import { api, auth } from "./api";
import { Form, useAction, useLoad } from "./ui";
import Roadmap from "./Roadmap";
import "./styles.css";

const Cards = ({ items, empty }) => items.length ? (
  <ul className="list">{items.map((r) => <li key={r.id}><a href={`#/r/${r.slug}`}>{r.title}</a><p>{r.description}</p></li>)}</ul>
) : <p>{empty}</p>;

function Explore() {
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(null);
  const { run, busy, error } = useAction();
  const load = (cursor) => run(async () => {
    const page = await api("/roadmaps" + (cursor ? `?cursor=${cursor}` : ""));
    setItems((old) => (cursor ? [...old, ...page.items] : page.items));
    setNext(page.nextCursor);
  });
  useEffect(() => { load(); }, []);
  return <><h1>Public roadmaps</h1>{error && <p className="error">{error}</p>}
    {busy && !items.length ? <p>Loading…</p> : <Cards items={items} empty="Nothing published yet." />}
    {next && <button disabled={busy} onClick={() => load(next)}>Load more</button>}</>;
}

function Mine({ saved }) {
  const { data, error } = useLoad(async () => saved ? (await api("/me/saved")).map((s) => s.roadmap) : api("/me/roadmaps"), [saved]);
  return <><h1>{saved ? "Saved" : "My roadmaps"}</h1>{error ? <p className="error">{error}</p> : !data ? <p>Loading…</p>
    : <Cards items={data} empty={saved ? "Save a roadmap to see it here." : "Create your first one with New roadmap."} />}</>;
}

const Generate = () => <><h1>New roadmap</h1><p>Describe your goal and get a week-by-week plan that fits your time.</p>
  <Form fields={[["goal", "What do you want to learn?"], ["experienceLevel", "Level", ["Beginner", "Intermediate", "Advanced"]], ["weeklyHours", "Hours per week", "number"], ["durationWeeks", "Duration in weeks (26 is about 6 months)", "number"], ["preferences", "Preferences (optional)", "textarea"]]}
    initial={{ weeklyHours: 10, durationWeeks: 24 }} submit="Generate roadmap"
    onSubmit={async (v) => { const r = await api("/ai/generate-roadmap", "POST", v); location.hash = `#/r/${r.data.slug}`; }} /></>;

function Login() {
  const [signup, setSignup] = useState(false);
  const google = useAction();
  return <><h1>{signup ? "Create account" : "Sign in"}</h1>
    <Form key={String(signup)} fields={[["email", "Email", "email"], ["password", "Password", "password"]]} submit={signup ? "Create account" : "Sign in"}
      onSubmit={async (v) => { await (signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, v.email, v.password); location.hash = "#/mine"; }} />
    <button onClick={() => google.run(async () => { await signInWithPopup(auth, new GoogleAuthProvider()); location.hash = "#/mine"; })}>Continue with Google</button>
    <button onClick={() => setSignup(!signup)}>{signup ? "I have an account" : "I'm new here"}</button>
    {google.error && <p className="error">{google.error}</p>}</>;
}

function App() {
  const [hash, setHash] = useState(location.hash);
  const [session, setSession] = useState({ ready: false });
  useEffect(() => {
    const change = () => setHash(location.hash);
    addEventListener("hashchange", change);
    const stop = onAuthStateChanged(auth, async (u) => {
      if (!u) return setSession({ ready: true });
      try { setSession({ ready: true, user: (await api("/me")).user }); }
      catch (e) { setSession({ ready: true, error: `Signed in, but the backend failed: ${e.message}` }); }
    });
    return () => { removeEventListener("hashchange", change); stop(); };
  }, []);
  const { ready, user, error } = session;
  const [, page = "", slug] = hash.split("/");
  const view = page === "r" ? <Roadmap key={slug} slug={slug} user={user} />
    : page === "" ? <Explore />
    : !user ? <Login />
    : page === "new" ? <Generate />
    : <Mine key={page} saved={page === "saved"} />;
  return <>
    <nav><a className="brand" href="#/">Trailhead</a><a href="#/">Explore</a>
      {user ? <><a href="#/mine">My roadmaps</a><a href="#/saved">Saved</a><a href="#/new">New roadmap</a><button onClick={() => signOut(auth).then(() => (location.hash = "#/"))}>Sign out</button></>
        : <a href="#/login">Sign in</a>}</nav>
    <main>{error && <p className="error">{error}</p>}{ready ? view : <p>Loading…</p>}</main>
  </>;
}

createRoot(document.getElementById("root")).render(<App />);
