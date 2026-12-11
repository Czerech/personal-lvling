import { useState } from "react";
import { act, removeWithXp, store, uid, useApp } from "../lib/store";
import { dayKey } from "../lib/xp";
import type { Series } from "../lib/types";
import { Bar, Empty, Field, Sheet, randomColor } from "../components/ui";
import { episodeCount, findShows, type ShowHit } from "../lib/lookup";

export function SeriesView() {
  const s = useApp();
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Series | null>(null);
  const today = dayKey();

  const plus = (x: Series) => {
    if (x.total && x.watched >= x.total) return;
    const watched = x.watched + 1;
    const finished = x.total > 0 && watched === x.total;
    act((st) => ({ ...st, series: st.series.map((y) => (y.id === x.id ? { ...y, watched } : y)) }), [
      { stat: "KUL", xp: 8, label: `${x.title}: odcinek ${watched}`, ref: x.id, kind: "episode" },
      ...(finished ? [{ stat: "KUL" as const, xp: 40, label: `Ukończony serial: ${x.title}`, ref: x.id, kind: "series_finish" }] : []),
    ]);
  };

  const minus = (x: Series) => {
    if (x.watched <= 0) return;
    // cofa XP za ostatni dzisiejszy odcinek tego serialu (pomyłka przy klikaniu)
    const last = [...s.events].reverse().find((e) => e.ref === x.id && e.kind === "episode" && e.date === today);
    store.set({
      ...s,
      series: s.series.map((y) => (y.id === x.id ? { ...y, watched: y.watched - 1 } : y)),
      events: s.events.filter((e) => e !== last && !(e.ref === x.id && e.kind === "series_finish")),
    });
  };

  const active = s.series.filter((x) => !x.total || x.watched < x.total);
  const done = s.series.filter((x) => x.total && x.watched >= x.total);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Seriale</h1>
          <p className="muted">Sala kinowa rośnie z Kulturą (KUL). +8 XP za odcinek, do 64 XP dziennie.</p>
        </div>
        <button onClick={() => setAdding(true)}>Dodaj serial</button>
      </header>

      {!s.series.length && (
        <Empty title="Śledź, na którym odcinku jesteś">
          <p>Wyszukaj serial, a liczbę odcinków pobiorę automatycznie z TVMaze.</p>
          <button onClick={() => setAdding(true)}>Dodaj serial</button>
        </Empty>
      )}

      <div className="series-grid">
        {[...active, ...done].map((x) => {
          const fin = x.total > 0 && x.watched >= x.total;
          return (
            <article key={x.id} className={"series sys" + (fin ? " fin" : "")}>
              <div className="series-cover" style={{ background: x.color }}>
                <span>{x.title.slice(0, 1)}</span>
              </div>
              <div className="series-body">
                <button className="link" onClick={() => setEdit(x)}>
                  <b>{x.title}</b>
                </button>
                <small>
                  {x.watched} / {x.total || "?"} odcinków {fin && "· ukończony"}
                </small>
                <Bar value={x.watched} max={x.total || Math.max(x.watched, 1)} tone={fin ? "gold" : "pink"} />
                <div className="row">
                  <button className="ghost small" onClick={() => minus(x)} aria-label="Cofnij odcinek">
                    −1
                  </button>
                  <button className="small" onClick={() => plus(x)} disabled={fin}>
                    +1 odcinek
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {adding && <AddSeries onClose={() => setAdding(false)} />}
      {edit && <EditSeries x={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function AddSeries({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<ShowHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ title: "", total: "", watched: "0", tvmazeId: null as number | null });

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      setRes(await findShows(q));
    } catch {
      setRes([]);
    } finally {
      setBusy(false);
    }
  };
  const pick = async (h: ShowHit) => {
    setF({ ...f, title: h.title, tvmazeId: h.id, total: "…" });
    const n = await episodeCount(h.id).catch(() => 0);
    setF((x) => ({ ...x, total: n ? String(n) : "" }));
  };
  const save = () => {
    if (!f.title.trim()) return;
    const x: Series = { id: uid(), title: f.title.trim(), total: Number(f.total) || 0, watched: Math.max(0, Number(f.watched) || 0), tvmazeId: f.tvmazeId, color: randomColor() };
    store.set({ ...store.get(), series: [...store.get().series, x] });
    onClose();
  };

  return (
    <Sheet title="Dodaj serial" onClose={onClose}>
      <div className="row">
        <input id="sr-q" type="search" placeholder="Tytuł serialu" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
        <button onClick={search} disabled={busy}>
          {busy ? "Szukam…" : "Szukaj"}
        </button>
      </div>
      {res && (
        <div className="results">
          {res.map((h) => (
            <button key={h.id} className={"hit" + (f.tvmazeId === h.id ? " on" : "")} onClick={() => pick(h)}>
              <b>{h.title}</b> <span>{h.year}</span>
            </button>
          ))}
          {!res.length && <p className="muted">Brak wyników. Wpisz dane ręcznie.</p>}
        </div>
      )}
      <Field label="Tytuł">
        <input id="sr-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <div className="grid2">
        <Field label="Wszystkie odcinki">
          <input id="sr-total" inputMode="numeric" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value })} />
        </Field>
        <Field label="Już obejrzane" hint="Wcześniej obejrzane odcinki nie dają XP">
          <input id="sr-watched" type="number" inputMode="numeric" value={f.watched} onChange={(e) => setF({ ...f, watched: e.target.value })} />
        </Field>
      </div>
      <button className="wide" onClick={save} disabled={!f.title.trim()}>
        Dodaj serial
      </button>
    </Sheet>
  );
}

function EditSeries({ x, onClose }: { x: Series; onClose: () => void }) {
  const s = useApp();
  const cur = s.series.find((y) => y.id === x.id) ?? x;
  const [confirm, setConfirm] = useState(false);
  const upd = (p: Partial<Series>) => store.set({ ...s, series: s.series.map((y) => (y.id === x.id ? { ...y, ...p } : y)) });
  return (
    <Sheet title={cur.title} onClose={onClose}>
      <div className="grid2">
        <Field label="Wszystkie odcinki">
          <input id="se-total" type="number" inputMode="numeric" value={cur.total || ""} onChange={(e) => upd({ total: Number(e.target.value) || 0 })} />
        </Field>
        <Field label="Obejrzane" hint="Ręczna zmiana nie daje XP">
          <input id="se-watched" type="number" inputMode="numeric" value={cur.watched} onChange={(e) => upd({ watched: Math.max(0, Number(e.target.value) || 0) })} />
        </Field>
      </div>
      <div className="danger">
        {confirm ? (
          <>
            <span>Usunąć serial? XP za niego też zniknie.</span>
            <button
              className="warn"
              onClick={() => {
                removeWithXp((st) => ({ ...st, series: st.series.filter((y) => y.id !== x.id) }), x.id);
                onClose();
              }}
            >
              Usuń
            </button>
          </>
        ) : (
          <button className="ghost" onClick={() => setConfirm(true)}>
            Usuń serial
          </button>
        )}
      </div>
    </Sheet>
  );
}
