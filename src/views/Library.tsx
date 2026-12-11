import { useMemo, useState } from "react";
import { act, removeWithXp, store, uid, useApp } from "../lib/store";
import type { AppState, Book, Bookcase as BC, BookStatus } from "../lib/types";
import { Bookcase, shelfUsage, spineCm } from "../components/Bookcase";
import { Empty, Field, Sheet, COLORS, randomColor } from "../components/ui";
import { canScan, findBooks, type BookHit } from "../lib/lookup";
import { Scanner } from "../components/Scanner";

const STATUSES: BookStatus[] = ["do przeczytania", "czytam", "przeczytana"];
const WOODS = ["#9b6a3c", "#6e4426", "#c9a27a", "#2f2a28", "#e9e2d4"];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

function place(s: AppState, b: Book): string {
  if (!b.bookcaseId) return b.lentTo ? `pożyczona: ${b.lentTo}` : "poza regałem";
  const bc = s.bookcases.find((x) => x.id === b.bookcaseId);
  const row = s.books.filter((x) => x.bookcaseId === b.bookcaseId && x.shelf === b.shelf).sort((a, c) => a.pos - c.pos);
  return `${bc?.name ?? "?"} · półka ${b.shelf + 1} · ${row.findIndex((x) => x.id === b.id) + 1}. od lewej`;
}

const endPos = (s: AppState, bcId: string | null, shelf: number) =>
  Math.max(-1, ...s.books.filter((b) => b.bookcaseId === bcId && b.shelf === shelf).map((b) => b.pos)) + 1;

export function Library() {
  const s = useApp();
  const [view, setView] = useState<"regal" | "tabela">("regal");
  const [bcId, setBcId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState(false); // karta książki; po zamknięciu książka zostaje zaznaczona do przenoszenia
  const choose = (id: string) => {
    setSel(id);
    setOpen(true);
  };
  const [adding, setAdding] = useState(false);
  const [editBc, setEditBc] = useState<BC | "new" | null>(null);
  const [sort, setSort] = useState<"title" | "author" | "status">("title");

  const current = s.bookcases.find((b) => b.id === bcId) ?? s.bookcases[0] ?? null;
  const hits = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return null;
    return s.books.filter((b) => norm(`${b.title} ${b.author} ${b.isbn}`).includes(n));
  }, [q, s.books]);
  const hitIds = hits ? new Set(hits.map((b) => b.id)) : null;
  const selected = s.books.find((b) => b.id === sel) ?? null;
  const unplaced = s.books.filter((b) => !b.bookcaseId);

  const onShelf = (shelf: number) => {
    if (!selected || !current) return;
    const pos = endPos(s, current.id, shelf);
    store.set({ ...s, books: s.books.map((b) => (b.id === selected.id ? { ...b, bookcaseId: current.id, shelf, pos, lentTo: "" } : b)) });
  };

  const sorted = [...(hits ?? s.books)].sort((a, b) => a[sort].localeCompare(b[sort], "pl"));

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Biblioteczka</h1>
          <p className="muted">
            {s.books.length} książek · {s.books.filter((b) => b.status === "przeczytana").length} przeczytanych · {s.bookcases.length} regałów
          </p>
        </div>
        <div className="row">
          <button onClick={() => setAdding(true)}>
            Dodaj książkę
          </button>
          <button className="ghost" onClick={() => setEditBc("new")}>
            Nowy regał
          </button>
        </div>
      </header>

      <div className="toolbar">
        <input id="lib-search" type="search" placeholder="Szukaj: tytuł, autor, ISBN" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg" role="tablist">
          <button className={view === "regal" ? "on" : ""} onClick={() => setView("regal")}>
            Regał
          </button>
          <button className={view === "tabela" ? "on" : ""} onClick={() => setView("tabela")}>
            Tabela
          </button>
        </div>
      </div>

      {hits && (
        <div className="hits sys">
          {hits.length === 0 && <span>Brak takiej książki w biblioteczce.</span>}
          {hits.slice(0, 6).map((b) => (
            <button
              key={b.id}
              className="hit"
              onClick={() => {
                if (b.bookcaseId) setBcId(b.bookcaseId);
                setSel(b.id);
                setOpen(false);
                setView("regal");
              }}
            >
              <b>{b.title}</b> <span>{place(s, b)}</span>
            </button>
          ))}
        </div>
      )}

      {view === "regal" ? (
        <>
          {!s.bookcases.length ? (
            <Empty title="Odtwórz swój pierwszy regał">
              <p>Podaj liczbę półek i ich szerokość w cm, tak jak w Twoim mieszkaniu. Potem ustawiaj na nich książki, a wyszukiwarka pokaże, gdzie stoi każda z nich.</p>
              <button onClick={() => setEditBc("new")}>Dodaj regał</button>
            </Empty>
          ) : (
            <>
              <div className="tabs scroll">
                {s.bookcases.map((b) => (
                  <button key={b.id} className={current?.id === b.id ? "on" : ""} onClick={() => setBcId(b.id)}>
                    {b.name}
                    <small>{b.room}</small>
                    {hits && hits.some((h) => h.bookcaseId === b.id) && <i className="dot" />}
                  </button>
                ))}
              </div>
              {current && (
                <div className="case-wrap paper">
                  <div className="case-head">
                    <span>
                      {current.room} · {current.shelves} półek × {current.widthCm} cm
                    </span>
                    <button className="ghost small" onClick={() => setEditBc(current)}>
                      Edytuj regał
                    </button>
                  </div>
                  <div className="case-scroll">
                    <Bookcase bc={current} books={s.books} hits={hitIds} selected={sel} onPick={(b) => choose(b.id)} onShelf={onShelf} />
                  </div>
                  {selected && !open && (
                    <p className="hint">
                      Zaznaczona: „{selected.title}”. Dotknij ciemnego miejsca na dowolnej półce, żeby ją tam przenieść.{" "}
                      <button className="ghost small" onClick={() => setSel(null)}>
                        Odznacz
                      </button>
                    </p>
                  )}
                </div>
              )}
              {unplaced.length > 0 && (
                <section className="sys card">
                  <h2>Poza regałem ({unplaced.length})</h2>
                  <div className="chips">
                    {unplaced.map((b) => (
                      <button key={b.id} className={"chip" + (sel === b.id ? " on" : "")} onClick={() => choose(b.id)}>
                        <i style={{ background: b.color }} /> {b.title}
                        {b.lentTo && <small> · u: {b.lentTo}</small>}
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      ) : (
        <div className="scroll sys card">
          <table className="stack">
            <thead>
              <tr>
                <th>
                  <button className="th" onClick={() => setSort("title")}>
                    Tytuł{sort === "title" ? " ▾" : ""}
                  </button>
                </th>
                <th>
                  <button className="th" onClick={() => setSort("author")}>
                    Autor{sort === "author" ? " ▾" : ""}
                  </button>
                </th>
                <th>
                  <button className="th" onClick={() => setSort("status")}>
                    Status{sort === "status" ? " ▾" : ""}
                  </button>
                </th>
                <th>Gdzie stoi</th>
                <th>Strony</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((b) => (
                <tr key={b.id} onClick={() => choose(b.id)} className="click">
                  <td>
                    <i className="swatch" style={{ background: b.color }} />
                    {b.title}
                  </td>
                  <td>{b.author}</td>
                  <td>{b.status}</td>
                  <td>{place(s, b)}</td>
                  <td>
                    {b.pagesRead}/{b.pages || "?"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!s.books.length && <p className="muted">Brak książek. Dodaj pierwszą.</p>}
        </div>
      )}

      {selected && open && <BookSheet key={selected.id} book={selected} onClose={() => setOpen(false)} />}
      {adding && (
        <AddBook
          defaultBc={current?.id ?? null}
          onClose={() => setAdding(false)}
          onAdded={(id, bc) => {
            setAdding(false);
            if (bc) setBcId(bc);
            setQ("");
            setSel(id);
            setOpen(false);
          }}
        />
      )}
      {editBc && (
        <BookcaseSheet
          bc={editBc === "new" ? null : editBc}
          onClose={() => setEditBc(null)}
          onSaved={(id) => {
            setBcId(id);
            setEditBc(null);
          }}
        />
      )}
    </div>
  );
}

function BookSheet({ book, onClose }: { book: Book; onClose: () => void }) {
  const s = useApp();
  const [pages, setPages] = useState("");
  const [confirm, setConfirm] = useState(false);
  const upd = (patch: Partial<Book>) => store.set({ ...s, books: s.books.map((b) => (b.id === book.id ? { ...b, ...patch } : b)) });
  const bc = s.bookcases.find((b) => b.id === book.bookcaseId);

  const logPages = () => {
    const n = Math.max(0, Math.round(Number(pages)));
    if (!n) return;
    const read = book.pages ? Math.min(book.pages, book.pagesRead + n) : book.pagesRead + n;
    act(
      (st) => ({ ...st, books: st.books.map((b) => (b.id === book.id ? { ...b, pagesRead: read, status: b.status === "do przeczytania" ? "czytam" : b.status } : b)) }),
      { stat: "INT", xp: Math.round(n / 2), label: `${n} stron: ${book.title}`, ref: book.id, kind: "pages" }
    );
    setPages("");
  };

  const setStatus = (status: BookStatus) => {
    if (status === book.status) return;
    if (status === "przeczytana") {
      act((st) => ({ ...st, books: st.books.map((b) => (b.id === book.id ? { ...b, status, pagesRead: b.pages || b.pagesRead } : b)) }), {
        stat: "INT",
        xp: 30 + Math.round((book.pages || 200) / 20),
        label: `Przeczytana: ${book.title}`,
        ref: book.id,
        kind: "book_finish",
      });
    } else {
      // cofnięcie "przeczytana" zabiera XP za ukończenie
      store.set({
        ...s,
        books: s.books.map((b) => (b.id === book.id ? { ...b, status } : b)),
        events: s.events.filter((e) => !(e.ref === book.id && e.kind === "book_finish")),
      });
    }
  };

  const move = (dir: -1 | 1) => {
    const row = s.books.filter((b) => b.bookcaseId === book.bookcaseId && b.shelf === book.shelf).sort((a, b) => a.pos - b.pos);
    const i = row.findIndex((b) => b.id === book.id);
    const j = i + dir;
    if (j < 0 || j >= row.length) return;
    const other = row[j];
    store.set({
      ...s,
      books: s.books.map((b) => (b.id === book.id ? { ...b, pos: other.pos } : b.id === other.id ? { ...b, pos: book.pos } : b)),
    });
  };

  return (
    <Sheet title={book.title} onClose={onClose}>
      <p className="muted">
        {book.author || "autor nieznany"}
        {book.year && ` · ${book.year}`}
        {book.isbn && ` · ISBN ${book.isbn}`}
      </p>
      <p className="place">{place(s, book)}</p>

      <div className="grid2">
        <Field label="Status">
          <select id="bk-status" value={book.status} onChange={(e) => setStatus(e.target.value as BookStatus)}>
            {STATUSES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Liczba stron">
          <input id="bk-pages" type="number" inputMode="numeric" value={book.pages || ""} onChange={(e) => upd({ pages: Number(e.target.value) || 0 })} />
        </Field>
      </div>

      {book.status !== "przeczytana" && (
        <div className="row log">
          <Field label={`Przeczytane: ${book.pagesRead}${book.pages ? " / " + book.pages : ""} stron`}>
            <input id="bk-log" type="number" inputMode="numeric" placeholder="ile stron dziś?" value={pages} onChange={(e) => setPages(e.target.value)} />
          </Field>
          <button onClick={logPages}>Zapisz czytanie</button>
        </div>
      )}

      <h3>Miejsce</h3>
      <div className="grid2">
        <Field label="Regał">
          <select
            id="bk-case"
            value={book.bookcaseId ?? ""}
            onChange={(e) => {
              const id = e.target.value || null;
              upd({ bookcaseId: id, shelf: 0, pos: endPos(s, id, 0) });
            }}
          >
            <option value="">poza regałem</option>
            {s.bookcases.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.room})
              </option>
            ))}
          </select>
        </Field>
        {bc && (
          <Field label="Półka (1 = górna)">
            <select id="bk-shelf" value={book.shelf} onChange={(e) => upd({ shelf: Number(e.target.value), pos: endPos(s, bc.id, Number(e.target.value)) })}>
              {Array.from({ length: bc.shelves }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1} (zajęte {Math.round(shelfUsage(s.books, bc, i))}/{bc.widthCm} cm)
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {bc && (
        <div className="row">
          <button className="ghost" onClick={() => move(-1)}>
            ← w lewo
          </button>
          <button className="ghost" onClick={() => move(1)}>
            w prawo →
          </button>
        </div>
      )}
      {!bc && (
        <Field label="Pożyczona komu?">
          <input id="bk-lent" value={book.lentTo} onChange={(e) => upd({ lentTo: e.target.value })} placeholder="np. Kasia, od 3 marca" />
        </Field>
      )}

      <Field label="Kolor grzbietu">
        <div className="colors">
          {COLORS.map((c) => (
            <button key={c} className={"color" + (book.color === c ? " on" : "")} style={{ background: c }} onClick={() => upd({ color: c })} aria-label={`Kolor ${c}`} />
          ))}
        </div>
      </Field>

      <div className="danger">
        {confirm ? (
          <>
            <span>Usunąć książkę? XP za nią też zniknie.</span>
            <button
              className="warn"
              onClick={() => {
                removeWithXp((st) => ({ ...st, books: st.books.filter((b) => b.id !== book.id) }), book.id);
                onClose();
              }}
            >
              Usuń
            </button>
            <button className="ghost" onClick={() => setConfirm(false)}>
              Anuluj
            </button>
          </>
        ) : (
          <button className="ghost" onClick={() => setConfirm(true)}>
            Usuń książkę
          </button>
        )}
      </div>
    </Sheet>
  );
}

function AddBook({ defaultBc, onClose, onAdded }: { defaultBc: string | null; onClose: () => void; onAdded: (id: string, bc: string | null) => void }) {
  const s = useApp();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<BookHit[] | null>(null);
  const [scan, setScan] = useState(false);
  const [f, setF] = useState({ title: "", author: "", pages: "", year: "", isbn: "", status: "do przeczytania" as BookStatus, bc: defaultBc ?? "", shelf: 0 });
  const bc = s.bookcases.find((b) => b.id === f.bc);

  const search = async (query = q) => {
    if (!query.trim()) return;
    setBusy(true);
    try {
      const r = await findBooks(query);
      setRes(r);
      if (r.length === 1) pick(r[0]);
    } catch {
      setRes([]);
    } finally {
      setBusy(false);
    }
  };
  const pick = (h: BookHit) => setF((x) => ({ ...x, title: h.title, author: h.author, pages: h.pages ? String(h.pages) : "", year: h.year, isbn: h.isbn }));

  const save = () => {
    if (!f.title.trim()) return;
    const id = uid();
    const bcId = f.bc || null;
    const book: Book = {
      id,
      title: f.title.trim(),
      author: f.author.trim(),
      isbn: f.isbn.trim(),
      pages: Number(f.pages) || 0,
      pagesRead: f.status === "przeczytana" ? Number(f.pages) || 0 : 0,
      year: f.year.trim(),
      status: f.status,
      bookcaseId: bcId,
      shelf: bcId ? f.shelf : 0,
      pos: endPos(s, bcId, f.shelf),
      color: randomColor(),
      lentTo: "",
      addedAt: new Date().toISOString(),
    };
    act((st) => ({ ...st, books: [...st.books, book] }), { stat: "INT", xp: 5, label: `Nowa książka: ${book.title}`, ref: id, kind: "book_add" });
    onAdded(id, bcId);
  };

  return (
    <Sheet title="Dodaj książkę" onClose={onClose}>
      {scan ? (
        <Scanner
          onCode={(code) => {
            setScan(false);
            setQ(code);
            search(code);
          }}
          onClose={() => setScan(false)}
        />
      ) : (
        <>
          <div className="row">
            <input
              id="add-q"
              type="search"
              placeholder="Tytuł albo ISBN"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && search()}
            />
            <button onClick={() => search()} disabled={busy}>
              {busy ? "Szukam…" : "Szukaj"}
            </button>
            {canScan() && (
              <button className="ghost" onClick={() => setScan(true)}>
                Skanuj kod
              </button>
            )}
          </div>
          {res && res.length > 1 && (
            <div className="results">
              {res.map((h, i) => (
                <button key={i} className={"hit" + (f.title === h.title && f.author === h.author ? " on" : "")} onClick={() => pick(h)}>
                  <b>{h.title}</b>
                  <span>
                    {h.author} {h.year && `· ${h.year}`} {h.pages ? `· ${h.pages} s.` : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
          {res && res.length === 0 && <p className="muted">Nic nie znalazłem. Uzupełnij dane ręcznie.</p>}
        </>
      )}

      <Field label="Tytuł">
        <input id="add-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <div className="grid2">
        <Field label="Autor">
          <input id="add-author" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        </Field>
        <Field label="Strony" hint={f.pages ? `grzbiet ok. ${spineCm(Number(f.pages)).toFixed(1)} cm` : undefined}>
          <input id="add-pages" type="number" inputMode="numeric" value={f.pages} onChange={(e) => setF({ ...f, pages: e.target.value })} />
        </Field>
        <Field label="Status">
          <select id="add-status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as BookStatus })}>
            {STATUSES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Regał">
          <select id="add-bc" value={f.bc} onChange={(e) => setF({ ...f, bc: e.target.value, shelf: 0 })}>
            <option value="">poza regałem</option>
            {s.bookcases.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        {bc && (
          <Field label="Półka (1 = górna)">
            <select id="add-shelf" value={f.shelf} onChange={(e) => setF({ ...f, shelf: Number(e.target.value) })}>
              {Array.from({ length: bc.shelves }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1} (wolne {Math.max(0, Math.round(bc.widthCm - shelfUsage(s.books, bc, i)))} cm)
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      <button className="wide" onClick={save} disabled={!f.title.trim()}>
        Dodaj do biblioteczki · +5 XP
      </button>
    </Sheet>
  );
}

function BookcaseSheet({ bc, onClose, onSaved }: { bc: BC | null; onClose: () => void; onSaved: (id: string) => void }) {
  const s = useApp();
  const [f, setF] = useState<BC>(bc ?? { id: uid(), name: `Regał ${s.bookcases.length + 1}`, room: "Salon", shelves: 5, widthCm: 80, wood: WOODS[0] });
  const [confirm, setConfirm] = useState(false);
  const save = () => {
    const clean = { ...f, shelves: Math.max(1, Math.min(12, Math.round(f.shelves))), widthCm: Math.max(20, Math.min(400, Math.round(f.widthCm))) };
    const books = s.books.map((b) => (b.bookcaseId === clean.id && b.shelf >= clean.shelves ? { ...b, shelf: clean.shelves - 1 } : b));
    store.set({ ...s, books, bookcases: bc ? s.bookcases.map((x) => (x.id === bc.id ? clean : x)) : [...s.bookcases, clean] });
    onSaved(clean.id);
  };
  return (
    <Sheet title={bc ? "Edytuj regał" : "Nowy regał"} onClose={onClose}>
      <div className="grid2">
        <Field label="Nazwa">
          <input id="bc-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Pokój">
          <input id="bc-room" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} />
        </Field>
        <Field label="Liczba półek">
          <input id="bc-shelves" type="number" inputMode="numeric" value={f.shelves} onChange={(e) => setF({ ...f, shelves: Number(e.target.value) })} />
        </Field>
        <Field label="Szerokość półki (cm)">
          <input id="bc-width" type="number" inputMode="numeric" value={f.widthCm} onChange={(e) => setF({ ...f, widthCm: Number(e.target.value) })} />
        </Field>
      </div>
      <Field label="Drewno">
        <div className="colors">
          {WOODS.map((c) => (
            <button key={c} className={"color" + (f.wood === c ? " on" : "")} style={{ background: c }} onClick={() => setF({ ...f, wood: c })} aria-label={`Drewno ${c}`} />
          ))}
        </div>
      </Field>
      <button className="wide" onClick={save}>
        Zapisz regał
      </button>
      {bc && (
        <div className="danger">
          {confirm ? (
            <>
              <span>Usunąć regał? Książki trafią do „poza regałem”.</span>
              <button
                className="warn"
                onClick={() => {
                  store.set({
                    ...s,
                    bookcases: s.bookcases.filter((x) => x.id !== bc.id),
                    books: s.books.map((b) => (b.bookcaseId === bc.id ? { ...b, bookcaseId: null } : b)),
                  });
                  onClose();
                }}
              >
                Usuń
              </button>
            </>
          ) : (
            <button className="ghost" onClick={() => setConfirm(true)}>
              Usuń regał
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
