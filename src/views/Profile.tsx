import { useState } from "react";
import { exportJson, importJson, store, useApp } from "../lib/store";
import { supabase, useSyncStatus } from "../lib/sync";
import { Field } from "../components/ui";
import { accountLevel, totals } from "../lib/xp";

export function Profile({ email }: { email: string | null }) {
  const s = useApp();
  const sync = useSyncStatus();
  const [io, setIo] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const download = () => {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `personal-lvling-${new Date().toLocaleDateString("sv-SE")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Profil</h1>
          <p className="muted">
            Poziom {accountLevel(totals(s).total).level} · {totals(s).total} XP łącznie · {s.events.length} zdarzeń
          </p>
        </div>
      </header>

      <section className="sys card">
        <h2>Łowca</h2>
        <Field label="Imię lub pseudonim">
          <input id="pf-name" value={s.profile.name} onChange={(e) => store.set({ ...s, profile: { ...s.profile, name: e.target.value } })} />
        </Field>
      </section>

      <section className="sys card">
        <h2>Synchronizacja</h2>
        {supabase ? (
          <>
            <p>
              Zalogowano jako <b>{email}</b>. Stan: <b>{sync}</b>. Zmiany pojawiają się na każdym urządzeniu, na którym się zalogujesz.
            </p>
            <button className="ghost" onClick={() => supabase!.auth.signOut()}>
              Wyloguj
            </button>
          </>
        ) : (
          <p>
            Tryb lokalny: dane są tylko w tej przeglądarce. Synchronizacja włączy się po skonfigurowaniu Supabase (instrukcja w README). Do tego czasu rób kopię
            zapasową poniżej.
          </p>
        )}
      </section>

      <section className="sys card">
        <h2>Kopia zapasowa</h2>
        <div className="row">
          <button onClick={download}>Pobierz plik JSON</button>
          <button
            className="ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(exportJson());
                setCopied(true);
              } catch {
                setIo(exportJson());
              }
            }}
          >
            {copied ? "Skopiowano" : "Kopiuj do schowka"}
          </button>
        </div>
        <Field label="Przywróć z kopii (wklej JSON)">
          <textarea id="pf-import" rows={4} value={io} onChange={(e) => setIo(e.target.value)} />
        </Field>
        <button
          className="ghost"
          onClick={() => {
            try {
              importJson(io);
              setMsg("Przywrócono dane z kopii.");
              setIo("");
            } catch (e) {
              setMsg((e as Error).message || "Nieprawidłowy plik.");
            }
          }}
          disabled={!io.trim()}
        >
          Przywróć
        </button>
        {msg && <p className="muted">{msg}</p>}
      </section>
    </div>
  );
}
