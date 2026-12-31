import { useCallback, useEffect, useState } from "react";

export function Button({ variant = "primary", className = "", type = "button", ...props }) {
  const cls = ["btn", variant === "ghost" ? "ghost" : "", variant === "danger" ? "danger" : "", className].filter(Boolean).join(" ");
  return <button type={type} className={cls} {...props} />;
}

export function TextField({ label, className = "", ...props }) {
  return (
    <label className="field">
      {label ? <span>{label}</span> : null}
      <input className={className} {...props} />
    </label>
  );
}

export function Card({ className = "", children, ...props }) {
  return <article className={`card ${className}`.trim()} {...props}>{children}</article>;
}

export function useLoad(fn, deps) {
  const [state, set] = useState({});
  const reload = useCallback(() => fn().then((data) => set({ data }), (e) => set({ error: e.message })), deps);
  useEffect(() => { set({}); reload(); }, [reload]);
  return { ...state, reload };
}

// runs an action and shows its error
export function useAction() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); return true; } catch (e) { setError(e.message); return false; } finally { setBusy(false); }
  };
  return { run, busy, error };
}

// one form for every create and edit: fields = [name, label, type or options]
export function Form({ fields, initial = {}, submit, onSubmit }) {
  const blank = () => Object.fromEntries(fields.map(([n, , t]) => [n, initial[n] ?? (Array.isArray(t) ? t[0].value ?? t[0] : t === "checkbox" ? true : "")]));
  const [values, set] = useState(blank);
  const { run, busy, error } = useAction();
  const send = (e) => {
    e.preventDefault();
    run(async () => { await onSubmit(values); if (!Object.keys(initial).length) set(blank()); });
  };
  return (
    <form onSubmit={send}>
      {fields.map(([name, label, type = "text"]) => {
        const props = { value: values[name], onChange: (e) => set({ ...values, [name]: type === "checkbox" ? e.target.checked : e.target.value }) };
        return (
          <label key={name}>{label}
            {Array.isArray(type) ? <select {...props}>{type.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
              : type === "textarea" ? <textarea rows="3" {...props} />
              : type === "checkbox" ? <input type="checkbox" checked={values[name]} onChange={props.onChange} />
              : <input type={type} required={name !== "preferences" && name !== "content" && name !== "description"} {...props} />}
          </label>
        );
      })}
      <button disabled={busy}>{busy ? "Working…" : submit}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
