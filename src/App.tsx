import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { startSync, supabase, useSyncStatus } from "./lib/sync";
import { Notices } from "./components/ui";
import { Home } from "./views/Home";
import { Library } from "./views/Library";
import { Workouts } from "./views/Workouts";
import { SeriesView } from "./views/SeriesView";
import { Shop } from "./views/Shop";
import { Profile } from "./views/Profile";

const TABS = [
  { id: "dom", label: "Dom", icon: "M3 11 12 3l9 8v10H3z" },
  { id: "biblioteka", label: "Biblioteka", icon: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 14-4-1z" },
  { id: "trening", label: "Trening", icon: "M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8" },
  { id: "seriale", label: "Seriale", icon: "M3 6h18v12H3zM8 21h8M12 18v3" },
  { id: "sklep", label: "Nagrody", icon: "M4 9h16v11H4zM2 6h20v3H2zM12 6v14M12 6c-2-4-6-3-5 0M12 6c2-4 6-3 5 0" },
  { id: "profil", label: "Profil", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6" },
];

function useHash() {
  const read = () => {
    const h = location.hash.slice(1);
    return TABS.some((t) => t.id === h) ? h : "dom";
  };
  const [tab, setTab] = useState(read);
  useEffect(() => {
    const f = () => {
      setTab(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return tab;
}

export default function App() {
  const tab = useHash();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);
  const sync = useSyncStatus();

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => (session ? startSync(session) : undefined), [session]);

  if (!ready) return <div className="boot">Łączenie z Systemem…</div>;
  if (supabase && !session) return <Auth />;

  return (
    <div className="app">
      <nav className="nav">
        <a className="brand" href="#dom">
          Personal <b>Lvling</b>
        </a>
        <div className="nav-tabs">
          {TABS.map((t) => (
            <a key={t.id} href={"#" + t.id} className={tab === t.id ? "on" : ""} aria-current={tab === t.id ? "page" : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              <span>{t.label}</span>
            </a>
          ))}
        </div>
        <span className={"sync sync-" + (sync === "zsynchronizowano" || sync === "lokalnie" ? "ok" : sync === "błąd" || sync === "offline" ? "bad" : "busy")}>{sync}</span>
      </nav>
      <main>
        {tab === "dom" && <Home />}
        {tab === "biblioteka" && <Library />}
        {tab === "trening" && <Workouts />}
        {tab === "seriale" && <SeriesView />}
        {tab === "sklep" && <Shop />}
        {tab === "profil" && <Profile email={session?.user.email ?? null} />}
      </main>
      <Notices />
    </div>
  );
}

function Auth() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMsg("");
    const r =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
        : await supabase.auth.signUp({ email: email.trim(), password: pass });
    setBusy(false);
    if (r.error) setMsg(r.error.message);
    else if (mode === "up" && !r.data.session) setMsg("Sprawdź skrzynkę i potwierdź adres e-mail.");
  };
  return (
    <div className="auth">
      <form className="sys auth-box" onSubmit={submit}>
        <p className="auth-sys">[ System ] Wykryto nowego Łowcę. Zaloguj się, aby kontynuować.</p>
        <h1>
          Personal <b>Lvling</b>
        </h1>
        <label className="field">
          <span>E-mail</span>
          <input id="au-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Hasło</span>
          <input
            id="au-pass"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            minLength={6}
            required
          />
        </label>
        <button className="wide" disabled={busy}>
          {busy ? "…" : mode === "in" ? "Zaloguj" : "Załóż konto"}
        </button>
        <button type="button" className="ghost wide" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Nie mam konta" : "Mam już konto"}
        </button>
        {msg && <p className="muted">{msg}</p>}
      </form>
    </div>
  );
}
