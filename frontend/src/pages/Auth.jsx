import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { auth } from "../lib/firebase.js";

const messages = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/email-already-in-use": "That email already has an account. Sign in instead.",
  "auth/weak-password": "Use at least 6 characters for the password.",
  "auth/popup-closed-by-user": "",
};

export default function Auth() {
  const { user } = useAuth();
  const { state } = useLocation();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={state?.from ?? "/dashboard"} replace />;

  const run = async (action) => {
    setBusy(true); setNote("");
    try { await action(); } catch (e) { setNote(messages[e.code] ?? e.message); }
    setBusy(false);
  };

  return (
    <div className="auth">
      <img className="logo" src="/logo.svg" alt="" width="52" height="52" />
      <h1>{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="lede">Sign in to create roadmaps and track your progress.</p>
      <button className="ghost google" disabled={busy} onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}>
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="18" height="18" />Continue with Google
      </button>
      <p className="or">or use your email</p>
      <form onSubmit={(e) => { e.preventDefault(); run(() => (signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, password)); }}>
        <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" required minLength={6} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button disabled={busy}>{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</button>
      </form>
      {note && <p className="error" role="alert">{note}</p>}
      <div className="auth-links">
        {!signup && <button className="link" onClick={() => email ? run(async () => { await sendPasswordResetEmail(auth, email); setNote("If that account exists, a reset link is on its way."); }) : setNote("Enter your email first.")}>Forgot password?</button>}
        <button className="link" onClick={() => { setSignup(!signup); setNote(""); }}>{signup ? "I already have an account" : "Create a new account"}</button>
      </div>
    </div>
  );
}
