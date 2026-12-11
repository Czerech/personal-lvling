import { useState } from "react";
import { act, removeWithXp, uid, useApp } from "../lib/store";
import { addDays, dayKey, parseDay } from "../lib/xp";
import type { Workout } from "../lib/types";
import { Bar, Empty, Field } from "../components/ui";

const TYPES = ["Siłownia", "Bieganie", "Rower", "Basen", "Joga", "Sztuki walki", "Spacer", "Inne"];

// XP tylko za treningi z dziś i wczoraj: zaległe wpisy zapisują się, ale nie dają XP (anty-farmienie).
export const workoutXp = (minutes: number) => 20 + Math.min(120, Math.round(minutes / 2));

function weekStart(k: string) {
  const d = parseDay(k);
  const day = (d.getDay() + 6) % 7;
  return addDays(k, -day);
}

export function Workouts() {
  const s = useApp();
  const today = dayKey();
  const [f, setF] = useState({ type: TYPES[0], minutes: "45", date: today, note: "" });
  const [confirm, setConfirm] = useState<string | null>(null);

  const save = () => {
    const minutes = Math.max(1, Math.round(Number(f.minutes) || 0));
    const w: Workout = { id: uid(), date: f.date || today, type: f.type, minutes, note: f.note.trim() };
    const recent = w.date >= addDays(today, -1) && w.date <= today;
    act(
      (st) => ({ ...st, workouts: [...st.workouts, w] }),
      recent ? { stat: "STR", xp: workoutXp(minutes), label: `${w.type}, ${minutes} min`, ref: w.id, kind: "workout" } : undefined
    );
    setF({ ...f, note: "" });
  };

  // ostatnie 8 tygodni: minuty
  const thisWeek = weekStart(today);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisWeek, -7 * (7 - i)));
  const perWeek = weeks.map((w) => s.workouts.filter((x) => weekStart(x.date) === w).reduce((a, x) => a + x.minutes, 0));
  const maxW = Math.max(60, ...perWeek);
  const list = [...s.workouts].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Trening</h1>
          <p className="muted">Siłownia rośnie razem z poziomem Siły (STR).</p>
        </div>
      </header>

      <section className="sys card">
        <h2>Zapisz trening</h2>
        <div className="grid4">
          <Field label="Rodzaj">
            <select id="wo-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Minuty">
            <input id="wo-min" type="number" inputMode="numeric" value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value })} />
          </Field>
          <Field label="Data">
            <input id="wo-date" type="date" value={f.date} max={today} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Notatka">
            <input id="wo-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="np. przysiad 5×5 80 kg" />
          </Field>
        </div>
        <button className="wide" onClick={save}>
          Zapisz · +{workoutXp(Number(f.minutes) || 0)} XP [STR]
        </button>
        <p className="muted">XP dostajesz za treningi z dziś i wczoraj, do 200 XP dziennie. Starsze wpisy trafiają do historii bez XP.</p>
      </section>

      <section className="sys card">
        <h2>Minuty w tygodniu</h2>
        <div className="weeks">
          {weeks.map((w, i) => (
            <div key={w} className="week">
              <span>{w === thisWeek ? "ten tydz." : parseDay(w).toLocaleDateString("pl-PL", { day: "numeric", month: "short" })}</span>
              <Bar value={perWeek[i]} max={maxW} tone={w === thisWeek ? "gold" : "cyan"} />
              <b>{perWeek[i]}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="sys card">
        <h2>Historia</h2>
        {!list.length && <Empty title="Brak treningów">Pierwszy zapisany trening odblokuje streak.</Empty>}
        <ul className="log-list">
          {list.slice(0, 60).map((w) => {
            const xp = s.events.filter((e) => e.ref === w.id).reduce((a, e) => a + e.xp, 0);
            return (
              <li key={w.id}>
                <div>
                  <b>{w.type}</b> · {w.minutes} min
                  <small>
                    {parseDay(w.date).toLocaleDateString("pl-PL", { weekday: "short", day: "numeric", month: "long" })}
                    {w.note && ` · ${w.note}`}
                  </small>
                </div>
                <span className="xp">{xp ? `+${xp} XP` : "bez XP"}</span>
                {confirm === w.id ? (
                  <button className="warn small" onClick={() => removeWithXp((st) => ({ ...st, workouts: st.workouts.filter((x) => x.id !== w.id) }), w.id)}>
                    Usuń
                  </button>
                ) : (
                  <button className="ghost small" onClick={() => setConfirm(w.id)} aria-label="Usuń trening">
                    ✕
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
