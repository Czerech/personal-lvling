import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// Na telefonie tabela zamienia się w karty: każda komórka dostaje etykietę z nagłówka.
const tableLabels = new MutationObserver(() => {
  for (const c of document.querySelectorAll<HTMLTableCellElement>(".stack td:not([data-l])")) {
    const t = c.closest("table");
    c.dataset.l = t?.rows[0]?.cells[c.cellIndex]?.textContent?.replace(" ▾", "") ?? "";
  }
});
tableLabels.observe(document.body, { childList: true, subtree: true });
