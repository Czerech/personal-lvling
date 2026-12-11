import { useEffect, type ReactNode } from "react";
import { useNotices, noticeStore } from "../lib/store";

export function Bar({ value, max, tone = "cyan" }: { value: number; max: number; tone?: "cyan" | "pink" | "gold" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={`bar bar-${tone}`} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <i style={{ width: pct + "%" }} />
    </div>
  );
}

// Panel wysuwany od dołu (telefon) / okno na środku (komputer).
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet sys" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="Zamknij">
            ✕
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Notices() {
  const list = useNotices();
  return (
    <div className="notices" aria-live="polite">
      {list.map((n) => (
        <div key={n.id} className={`notice sys tone-${n.tone}`} onClick={() => noticeStore.dismiss(n.id)}>
          <b>[ {n.title} ]</b>
          {n.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {children}
    </div>
  );
}

export const COLORS = ["#c0392b", "#2c6fbb", "#2f8f6b", "#e5c15a", "#6b4aa5", "#e08a4a", "#1f2a44", "#d9d2c0", "#ff5ca8", "#3a3a3a", "#8a5a3a", "#5cc8ff"];
export const randomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];
