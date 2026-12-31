import { auth } from "./firebase.js";

export async function api(path, method = "GET", body) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch((import.meta.env.VITE_API_URL || "http://localhost:4000/api") + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.issues?.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") || data.message || `Request failed (${res.status})`);
  return data;
}
