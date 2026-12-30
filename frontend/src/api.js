import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const env = import.meta.env;
export const auth = getAuth(initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
}));

export async function api(path, method = "GET", body) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch((env.VITE_API_URL || "http://localhost:3000/api") + path, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.issues?.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") || data.message || "Request failed");
  return data;
}
