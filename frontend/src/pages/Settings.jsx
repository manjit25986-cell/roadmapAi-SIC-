import InstallCard from "../components/InstallCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { logout } from "../lib/firebase.js";

export default function Settings({ mode, setMode }) {
  const { user } = useAuth();
  return (
    <div className="settings">
      <h1>Settings</h1>
      <InstallCard />
      <section className="card">
        <h3>Appearance</h3>
        <div className="segmented">
          {["light", "dark", "system"].map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m[0].toUpperCase() + m.slice(1)}</button>
          ))}
        </div>
      </section>
      <section className="card">
        <h3>Account</h3>
        <p className="muted">{user ? user.email : "You are not signed in."}</p>
        {user && <button className="ghost" onClick={logout}>Sign out</button>}
      </section>
    </div>
  );
}
