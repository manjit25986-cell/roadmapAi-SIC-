import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { auth } from "../config/firebase.js";
import { api } from "../services/api.js";
import { login, logout } from "../services/auth.js";

export default function AuthTest() {
  const [user, setUser] = useState(null);
  const [result, setResult] = useState("");

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const run = async (action) => {
    try {
      setResult(await action());
    } catch (err) {
      setResult(err.message);
    }
  };

  const callMe = async () => JSON.stringify(await api("/me"), null, 2);
  const getToken = async () => auth.currentUser.getIdToken();

  if (!user) {
    return (
      <>
        <button onClick={() => run(async () => { await login(); return ""; })}>
          Sign in with Google
        </button>
        <pre>{result}</pre>
      </>
    );
  }

  return (
    <>
      <p>Signed in as {user.email}</p>
      <button onClick={() => run(callMe)}>Call /api/me</button>
      <button onClick={() => run(getToken)}>Show token for Postman</button>
      <button onClick={() => run(async () => { await logout(); return ""; })}>Sign out</button>
      <button
        onClick={() =>
          run(async () =>
            JSON.stringify(
              await api("/ai/generate-roadmap", { goal: "Become a backend developer" }),
              null,
              2
            )
          )
        }
      >
        Generate roadmap
      </button>
      <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{result}</pre>
    </>
  );
}
