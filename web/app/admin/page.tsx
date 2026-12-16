"use client";

import { useState } from "react";
import s from "./admin.module.css";

type Row = Record<string, string>;
type Data = { signups: Row[]; feedback: Row[] };

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString() : "");

export default function Admin() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    setBusy(false);
    if (r?.ok) setData(j);
    else setError(j?.error ?? "Could not reach the server.");
  }

  function csv() {
    const rows = ["email,signed up", ...data!.signups.map((x) => `${x.email},${x.at}`)].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows], { type: "text/csv" }));
    a.download = "museaura-early-access.csv";
    a.click();
  }

  if (!data) {
    return (
      <main className={s.wrap}>
        <form className={s.login} onSubmit={load}>
          <h1>MuseAura admin</h1>
          <input type="password" autoFocus required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Admin password" />
          <button disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
          {error && <p className={s.err}>{error}</p>}
        </form>
      </main>
    );
  }
  return (
    <main className={s.wrap}>
      <header className={s.top}>
        <h1>MuseAura admin</h1>
        <div>
          <button onClick={load}>Refresh</button>
          <button onClick={() => { setData(null); setPassword(""); }}>Sign out</button>
        </div>
      </header>
      <div className={s.stats}>
        <div><b>{data.signups.length}</b><span>Early access sign-ups</span></div>
        <div><b>{data.feedback.length}</b><span>Feedback notes</span></div>
      </div>

      <section>
        <div className={s.row}>
          <h2>Early access</h2>
          <button onClick={csv} disabled={!data.signups.length}>Download CSV</button>
        </div>
        {data.signups.length ? (
          <table>
            <thead><tr><th>Email</th><th>When</th></tr></thead>
            <tbody>{data.signups.map((x, i) => <tr key={i}><td>{x.email}</td><td>{when(x.at)}</td></tr>)}</tbody>
          </table>
        ) : <p className={s.empty}>No sign-ups yet.</p>}
      </section>

      <section>
        <h2>Feedback</h2>
        {data.feedback.length ? (
          <ul className={s.notes}>
            {data.feedback.map((x, i) => (
              <li key={i}><span>{x.topic} · {when(x.at)}</span><p>{x.message}</p></li>
            ))}
          </ul>
        ) : <p className={s.empty}>No feedback yet.</p>}
      </section>
    </main>
  );
}
