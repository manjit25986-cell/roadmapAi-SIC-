import { onAuthStateChanged } from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { auth } from "../lib/firebase.js";

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true });
  useEffect(() => onAuthStateChanged(auth, async (fb) => {
    // the database user has the id used for ownership checks
    try {
      setState({ user: fb ? (await api("/me")).user : null, loading: false });
    } catch (e) {
      setState({ user: null, loading: false, error: `Signed in, but the server failed: ${e.message}` });
    }
  }), []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
