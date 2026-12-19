"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import styles from "./EmailDirectory.module.css";

const pageSize = 10;
const labels = {
  nl: { all: "Alle statussen", previous: "Vorige pagina", next: "Volgende pagina", of: "van", loaded: "geladen" },
  en: { all: "All statuses", previous: "Previous page", next: "Next page", of: "of", loaded: "loaded" },
  de: { all: "Alle Status", previous: "Vorherige Seite", next: "Nächste Seite", of: "von", loaded: "geladen" },
};

type Props<Row> = {
  locale: string;
  rows: Row[];
  search: string;
  searchText: (row: Row) => string;
  statusLabel: string;
  status: (row: Row) => string;
  options: Record<string, string>;
  extraFilter?: ReactNode;
  onChange?: () => void;
  more: string;
  loadMore?: () => void;
  disabled?: boolean;
  empty: string;
  message?: ReactNode;
  children: (rows: Row[]) => ReactNode;
};

// Keep searches local to the already loaded records. Only the server cursor
// (and the optional campaign filter) belongs in a request.
export function DirectoryPanel<Row>(props: Props<Row>) {
  const t = labels[props.locale === "de" || props.locale === "en" ? props.locale : "nl"];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const term = query.trim().toLocaleLowerCase();
  const filtered = props.rows.filter(row =>
    (!filter || props.status(row) === filter) &&
    (!term || props.searchText(row).toLocaleLowerCase().includes(term))
  );
  const count = filtered.length;
  const last = Math.max(0, Math.ceil(count / pageSize) - 1);
  const current = Math.min(page, last);
  const start = current * pageSize;
  const end = Math.min(start + pageSize, count);
  function changePage(target: number) {
    setPage(target);
    props.onChange?.();
  }

  return <div className={styles.panel}>
    <div className={styles.tools}>
      <label className={styles.search}>
        <Search size={17} aria-hidden="true" />
        <input type="search" autoComplete="off" spellCheck={false} aria-label={props.search}
          placeholder={props.search} value={query} onChange={event => {
            setQuery(event.target.value);
            changePage(0);
          }} />
      </label>
      <select value={filter} aria-label={props.statusLabel} onChange={event => {
        setFilter(event.target.value);
        changePage(0);
      }}>
        <option value="">{t.all}</option>
        {Object.entries(props.options).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select>
      {props.extraFilter}
      <div className={styles.pager}>
        <span aria-live="polite">
          {count > 0 && <>{start + 1}–{end} {t.of} </>}{count}
          {props.rows.length !== count && <> · {props.rows.length} {t.loaded}</>}
        </span>
        {last > 0 && <>
          <button type="button" className={styles.arrow} aria-label={t.previous} disabled={current === 0 || props.disabled}
            onClick={() => changePage(current - 1)}><ChevronLeft size={17} aria-hidden="true" /></button>
          <button type="button" className={styles.arrow} aria-label={t.next} disabled={current === last || props.disabled}
            onClick={() => changePage(current + 1)}><ChevronRight size={17} aria-hidden="true" /></button>
        </>}
        {props.loadMore && current === last && <button type="button" disabled={props.disabled} onClick={() => {
          changePage(Math.floor(count / pageSize));
          props.loadMore?.();
        }}>{props.more}</button>}
      </div>
    </div>
    {props.message}
    {count ? props.children(filtered.slice(start, end)) : props.empty && <p className={styles.message} role="status">{props.empty}</p>}
  </div>;
}
