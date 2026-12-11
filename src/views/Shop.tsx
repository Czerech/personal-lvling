import { useState } from "react";
import { noticeStore, store, uid, useApp } from "../lib/store";
import { totals } from "../lib/xp";
import type { Reward } from "../lib/types";
import { Bar, Empty, Field, Sheet } from "../components/ui";

const pln = (n: number) => n.toLocaleString("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });

export function Shop() {
  const s = useApp();
  const t = totals(s);
  const [edit, setEdit] = useState<Reward | "new" | null>(null);
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const spentPLN = s.claims.filter((c) => {
    const d = new Date(c.at);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` === monthKey;
  }).reduce((a, c) => a + c.pricePLN, 0);
  const left = s.profile.budgetPLN - spentPLN;

  const claim = (r: Reward) => {
    if (t.wallet < r.costXp || left < r.pricePLN) return;
    store.set({ ...s, claims: [...s.claims, { id: uid(), rewardId: r.id, name: r.name, at: new Date().toISOString(), xp: r.costXp, pricePLN: r.pricePLN }] });
    noticeStore.push({ title: "Nagroda odblokowana", lines: [r.name, `−${r.costXp} XP · możesz wydać ${pln(r.pricePLN)} z budżetu`], tone: "level" });
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Sklep nagród</h1>
          <p className="muted">XP odblokowuje wydanie Twoich własnych pieniędzy z miesięcznego budżetu na nagrody. Wydawanie XP nie obniża poziomu.</p>
        </div>
        <button onClick={() => setEdit("new")}>Nowa nagroda</button>
      </header>

      <section className="sys card wallet">
        <div>
          <b>{t.wallet}</b>
          <span>XP do wydania</span>
        </div>
        <div>
          <b>{pln(Math.max(0, left))}</b>
          <span>zostało w budżecie w tym miesiącu</span>
        </div>
        <div className="budget">
          <Field label="Miesięczny budżet nagród (zł)">
            <input
              id="shop-budget"
              type="number"
              inputMode="numeric"
              value={s.profile.budgetPLN}
              onChange={(e) => store.set({ ...s, profile: { ...s.profile, budgetPLN: Math.max(0, Number(e.target.value) || 0) } })}
            />
          </Field>
          <Bar value={spentPLN} max={s.profile.budgetPLN} tone="gold" />
          <small>
            wydane {pln(spentPLN)} z {pln(s.profile.budgetPLN)}
          </small>
        </div>
      </section>

      {!s.rewards.length && <Empty title="Dodaj pierwszą nagrodę">Ustal, co kupisz sobie za zdobyte XP.</Empty>}
      <div className="rewards">
        {s.rewards.map((r) => {
          const xpOk = t.wallet >= r.costXp;
          const moneyOk = left >= r.pricePLN;
          return (
            <article key={r.id} className="reward sys">
              <button className="link" onClick={() => setEdit(r)}>
                <b>{r.name}</b>
              </button>
              <div className="price">
                <span>{r.costXp} XP</span>
                <span>{pln(r.pricePLN)}</span>
              </div>
              <Bar value={Math.min(t.wallet, r.costXp)} max={r.costXp} tone={xpOk ? "gold" : "cyan"} />
              <button onClick={() => claim(r)} disabled={!xpOk || !moneyOk}>
                {xpOk ? (moneyOk ? "Odbierz" : "Brak budżetu w tym miesiącu") : `Brakuje ${r.costXp - t.wallet} XP`}
              </button>
            </article>
          );
        })}
      </div>

      {s.claims.length > 0 && (
        <section className="sys card">
          <h2>Odebrane nagrody</h2>
          <ul className="log-list">
            {[...s.claims].reverse().map((c) => (
              <li key={c.id}>
                <div>
                  <b>{c.name}</b>
                  <small>{new Date(c.at).toLocaleDateString("pl-PL", { day: "numeric", month: "long" })}</small>
                </div>
                <span className="xp">
                  −{c.xp} XP · {pln(c.pricePLN)}
                </span>
                <button className="ghost small" onClick={() => store.set({ ...s, claims: s.claims.filter((x) => x.id !== c.id) })}>
                  Cofnij
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {edit && <RewardSheet r={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function RewardSheet({ r, onClose }: { r: Reward | null; onClose: () => void }) {
  const s = useApp();
  const [f, setF] = useState({ name: r?.name ?? "", costXp: String(r?.costXp ?? 500), pricePLN: String(r?.pricePLN ?? 50) });
  const save = () => {
    if (!f.name.trim()) return;
    const x: Reward = { id: r?.id ?? uid(), name: f.name.trim(), costXp: Math.max(1, Math.round(Number(f.costXp) || 0)), pricePLN: Math.max(0, Number(f.pricePLN) || 0) };
    store.set({ ...s, rewards: r ? s.rewards.map((y) => (y.id === r.id ? x : y)) : [...s.rewards, x] });
    onClose();
  };
  return (
    <Sheet title={r ? "Edytuj nagrodę" : "Nowa nagroda"} onClose={onClose}>
      <Field label="Nagroda">
        <input id="rw-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="np. nowy tom mangi" />
      </Field>
      <div className="grid2">
        <Field label="Koszt w XP" hint="ok. 150–250 XP to jeden aktywny dzień">
          <input id="rw-xp" type="number" inputMode="numeric" value={f.costXp} onChange={(e) => setF({ ...f, costXp: e.target.value })} />
        </Field>
        <Field label="Cena (zł)">
          <input id="rw-pln" type="number" inputMode="decimal" value={f.pricePLN} onChange={(e) => setF({ ...f, pricePLN: e.target.value })} />
        </Field>
      </div>
      <button className="wide" onClick={save}>
        Zapisz
      </button>
      {r && (
        <button
          className="ghost wide"
          onClick={() => {
            store.set({ ...s, rewards: s.rewards.filter((y) => y.id !== r.id) });
            onClose();
          }}
        >
          Usuń nagrodę
        </button>
      )}
    </Sheet>
  );
}
