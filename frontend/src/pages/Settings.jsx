import InstallCard from "../components/InstallCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { logout } from "../lib/firebase.js";

export default function Settings({ mode, setMode }) {
  const { user } = useAuth();
  return (
    <div className="settings">
      <header className="page-head"><h1 className="page-title">Settings</h1></header>
      <section className="panel">
        <h3>Appearance</h3>
        <div className="seg" role="group" aria-label="Theme">
          {["light", "dark", "system"].map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m[0].toUpperCase() + m.slice(1)}</button>
          ))}
        </div>
      </section>
      <InstallCard />
      <section className="panel">
        <h3>Account</h3>
        <p className="muted">{user ? user.email : "You’re not signed in."}</p>
        {user && <button className="ghost" onClick={logout}>Sign out</button>}
      </section>
    </div>
  );
}
