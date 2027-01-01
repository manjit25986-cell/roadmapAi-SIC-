import { Smartphone, X } from "lucide-react";
import { useState } from "react";
import { useInstall } from "../lib/install.js";

// compact: a dismissible banner that only shows when installing is possible.
// full: a card for Settings that always explains how.
export default function InstallCard({ compact = false }) {
  const { installed, canPrompt, ios, install } = useInstall();
  const [hidden, setHidden] = useState(() => compact && localStorage.getItem("hide-install") === "1");
  if (installed || hidden) return null;
  if (compact && !canPrompt && !ios) return null;

  const text = canPrompt
    ? "Add it to your home screen to open it like an app, without the browser bar."
    : ios
      ? "In Safari, tap the Share button, then choose Add to Home Screen."
      : "Open your browser menu and choose Install app or Add to Home screen.";
  const dismiss = () => { localStorage.setItem("hide-install", "1"); setHidden(true); };

  return (
    <section className={compact ? "install compact" : "install"}>
      <Smartphone size={22} aria-hidden="true" />
      <div>
        <h3>Install Pathly</h3>
        <p>{text}</p>
        <button onClick={() => (canPrompt ? install() : alert(text))}>Download app</button>
      </div>
      {compact && <button className="icon-btn" aria-label="Dismiss" onClick={dismiss}><X size={18} /></button>}
    </section>
  );
}
