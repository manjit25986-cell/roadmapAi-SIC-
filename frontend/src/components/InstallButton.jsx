import { Download } from "lucide-react";
import { useInstall } from "../lib/install.js";

export default function InstallButton() {
  const { installed, canPrompt, ios, install } = useInstall();
  if (installed) return null;

  const click = () => {
    if (canPrompt) return install();
    alert(ios
      ? "Tap the Share button, then 'Add to Home Screen'."
      : "Open your browser menu, then choose 'Install app' or 'Add to Home screen'.");
  };

  return (
    <button onClick={click}
      style={{ position: "fixed", right: 16, bottom: "calc(84px + env(safe-area-inset-bottom, 0px))", zIndex: 50, display: "flex", alignItems: "center", gap: 8 }}>
      <Download size={18} aria-hidden="true" />
      Download app
    </button>
  );
}
