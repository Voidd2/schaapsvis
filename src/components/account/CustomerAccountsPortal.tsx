"use client";

import { useEffect, useState } from "react";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { CustomerDetails } from "./CustomerDetails";
import { DirectoryPanel } from "./DirectoryPanel";
import styles from "./EmailDirectory.module.css";

type Customer = {
  id: string;
  full_name: string;
  email: string;
  email_verified: number | boolean;
  account_status: "active" | "locked";
  created_at: string;
  newsletter_status: string;
  student_pass_status: string | null;
};

type CustomerPage = { customers: Customer[]; hasMore: boolean; nextCursor: string | null };

export function CustomerAccountsPortal({ locale }: { locale: string }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [request, setRequest] = useState<{ after: string | null }>({ after: null });
  const [hasMore, setHasMore] = useState(false);
  const [selected,setSelected] = useState<Customer|null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const copy = locale === "en"
    ? {
        title: "Customer accounts", intro: "Select a customer to view email addresses, student applications and any shared visit details.",
        action: "Action", retry: "Try again", loadError: "Could not load accounts.",
        name: "Name", email: "Email", verified: "Email verified", notVerified: "Not verified", created: "Account created",
        account: "Account", active: "Active", locked: "Locked", newsletter: "Email offers", pass: "Student discount",
        subscribed: "Subscribed", pending: "Confirmation pending", unsubscribed: "Unsubscribed", noSubscription: "Not subscribed",
        approved: "Approved", rejected: "Rejected", noPass: "No active pass", lock: "Lock account", restore: "Restore account",
        search: "Filter loaded accounts", more: "Load more", loading: "Loading accounts…", empty: "No customer accounts found.",
        denied: "Could not load accounts. Sign in as an approved administrator from an allowed IP address.",
        failed: "The change could not be saved. Reload the page and try again.", lockedNotice: "Account locked; active sessions have been revoked.",
        restoredNotice: "Account restored. The customer must sign in again.", confirmLock: "Lock this customer account? Their active sessions will be revoked.",
        confirmRestore: "Restore this customer account? The customer will need to sign in again.", yes: "Yes", no: "No",
      }
    : locale === "de"
      ? {
          title: "Kundenkonten", intro: "Wählen Sie ein Konto, um E-Mail-Adressen, Anträge und freigegebene Besuchsdaten zu sehen.",
          action: "Aktion", retry: "Erneut versuchen", loadError: "Konten konnten nicht geladen werden.",
          name: "Name", email: "E-Mail", verified: "E-Mail bestätigt", notVerified: "Nicht bestätigt", created: "Konto erstellt",
          account: "Konto", active: "Aktiv", locked: "Gesperrt", newsletter: "E-Mail-Angebote", pass: "Studentenrabatt",
          subscribed: "Abonniert", pending: "Bestätigung ausstehend", unsubscribed: "Abgemeldet", noSubscription: "Nicht angemeldet",
          approved: "Genehmigt", rejected: "Abgelehnt", noPass: "Kein aktiver Pass", lock: "Konto sperren", restore: "Konto entsperren",
          search: "Geladene Konten filtern", more: "Weitere laden", loading: "Konten werden geladen…", empty: "Keine Kundenkonten gefunden.",
          denied: "Konten konnten nicht geladen werden. Melden Sie sich als freigegebener Administrator von einer erlaubten IP-Adresse an.",
          failed: "Die Änderung konnte nicht gespeichert werden. Laden Sie die Seite neu und versuchen Sie es erneut.", lockedNotice: "Konto gesperrt; aktive Sitzungen wurden beendet.",
          restoredNotice: "Konto wiederhergestellt. Der Kunde muss sich erneut anmelden.", confirmLock: "Dieses Kundenkonto sperren? Aktive Sitzungen werden beendet.",
          confirmRestore: "Dieses Kundenkonto wiederherstellen? Der Kunde muss sich erneut anmelden.", yes: "Ja", no: "Nein",
        }
      : {
          title: "Klantaccounts", intro: "Klik op een klant voor e-mailadressen, studentenaanvragen en gedeelde bezoekgegevens.",
          action: "Actie", retry: "Opnieuw proberen", loadError: "Accounts laden is niet gelukt.",
          name: "Naam", email: "E-mail", verified: "E-mail bevestigd", notVerified: "Niet bevestigd", created: "Account aangemaakt",
          account: "Account", active: "Actief", locked: "Geblokkeerd", newsletter: "E-maildeals", pass: "Studentenkorting",
          subscribed: "Aangemeld", pending: "Bevestiging open", unsubscribed: "Afgemeld", noSubscription: "Niet aangemeld",
          approved: "Goedgekeurd", rejected: "Afgewezen", noPass: "Geen geldige pas", lock: "Account blokkeren", restore: "Account herstellen",
          search: "Door geladen accounts zoeken", more: "Meer laden", loading: "Accounts laden…", empty: "Geen klantaccounts gevonden.",
          denied: "Accounts konden niet worden geladen. Log in als goedgekeurde beheerder vanaf een toegestaan IP-adres.",
          failed: "De wijziging kon niet worden opgeslagen. Herlaad de pagina en probeer het opnieuw.", lockedNotice: "Account geblokkeerd; actieve sessies zijn ingetrokken.",
          restoredNotice: "Account hersteld. De klant moet opnieuw inloggen.", confirmLock: "Dit klantaccount blokkeren? Actieve sessies worden ingetrokken.",
          confirmRestore: "Dit klantaccount herstellen? De klant moet opnieuw inloggen.", yes: "Ja", no: "Nee",
        };

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function read() {
      try {
        const query = request.after ? `?cursor=${encodeURIComponent(request.after)}` : "";
        const response = await fetch(`/api/members/admin/customers${query}`, { credentials: "same-origin", cache: "no-store", signal });
        if (signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          setCustomers([]);
          setSelected(null);
          setCursor(null);
          setHasMore(false);
          setError(copy.denied);
          return;
        }
        if (!response.ok) throw new Error("load-failed");
        const page = await response.json() as CustomerPage;
        if (signal.aborted) return;
        setError("");
        setCustomers(current => request.after ? [...current, ...page.customers] : page.customers);
        setCursor(page.nextCursor);
        setHasMore(page.hasMore);
      } catch {
        if (!signal.aborted) setError(copy.loadError);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    void read();
    return () => controller.abort();
  }, [request, copy.denied, copy.loadError]);

  function loadNext() {
    setError("");
    setLoading(true);
    setRequest({ after: cursor });
  }

  const updateStatus = async (customer: Customer) => {
    const nextStatus = customer.account_status === "active" ? "locked" : "active";
    const prompt = nextStatus === "locked" ? copy.confirmLock : copy.confirmRestore;
    if (!window.confirm(prompt)) return;
    setBusyId(customer.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/members/admin/customers/${customer.id}/status`, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!response.ok) throw new Error("save-failed");
      setCustomers((current) => current.map((item) => item.id === customer.id ? { ...item, account_status: nextStatus } : item));
      setNotice(nextStatus === "locked" ? copy.lockedNotice : copy.restoredNotice);
    } catch {
      setError(copy.failed);
    } finally {
      setBusyId("");
    }
  };

  const newsletterLabel = (status: string) => status === "subscribed" ? copy.subscribed
    : status === "pending" ? copy.pending : status === "unsubscribed" ? copy.unsubscribed : copy.noSubscription;
  const passLabel = (status: string | null) => status === "active" ? copy.active : copy.noPass;

  const date = new Intl.DateTimeFormat(locale, {dateStyle: "medium", timeZone: "Europe/Amsterdam"});

  return <main className="section-wrap py-10">
    <h1 className="text-3xl">{copy.title}</h1>
    <p className={styles.intro}>{copy.intro}</p>
    {error === copy.denied ? <p role="alert" className={styles.alert}>{error}</p> :
      <DirectoryPanel
        locale={locale}
        rows={customers}
        search={copy.search}
        searchText={customer => `${customer.full_name} ${customer.email}`}
        statusLabel={copy.account}
        status={customer => customer.account_status}
        options={{active: copy.active, locked: copy.locked}}
        disabled={loading || Boolean(busyId)}
        more={copy.more}
        loadMore={hasMore && cursor && error !== copy.loadError ? loadNext : undefined}
        empty={loading || error ? "" : copy.empty}
        message={<>
          {error && <p role="alert" className={styles.alert}>
            {error} {error === copy.loadError && <button className="underline" type="button" onClick={loadNext}>{copy.retry}</button>}
          </p>}
          {notice && <p role="status" className={styles.message}>{notice}</p>}
          {loading && <p role="status" className={styles.message}>{copy.loading}</p>}
        </>}
      >
        {rows => <table className={`${styles.directory} ${styles.customers}`}>
          <thead><tr>
            <th scope="col">{copy.name} · {copy.email}</th>
            <th scope="col">{copy.account}</th>
            <th scope="col">{copy.newsletter}</th>
            <th scope="col">{copy.pass}</th>
            <th scope="col">{copy.action}</th>
          </tr></thead>
          <tbody>{rows.map(customer => {
            const active = customer.account_status === "active";
            const Icon = active ? LockKeyhole : LockKeyholeOpen;
            return <tr className={styles.entry} key={customer.id}>
              <th scope="row">
                <button type="button" aria-haspopup="dialog" className={styles.identity} onClick={() => setSelected(customer)}>
                  {customer.full_name}<small>{customer.email}</small>
                </button>
              </th>
              <td data-label={copy.account}>
                <span>
                  <span className={styles.badge} data-status={customer.account_status}>{active ? copy.active : copy.locked}</span>
                  <small>{customer.email_verified ? copy.verified : copy.notVerified}</small>
                  <time dateTime={customer.created_at} title={copy.created}>
                    <span className="sr-only">{copy.created} </span>{date.format(new Date(customer.created_at))}
                  </time>
                </span>
              </td>
              <td data-label={copy.newsletter}>
                <span><span className={styles.badge} data-status={customer.newsletter_status}>{newsletterLabel(customer.newsletter_status)}</span></span>
              </td>
              <td data-label={copy.pass}>{passLabel(customer.student_pass_status)}</td>
              <td>
                <button className={styles.action} type="button" disabled={Boolean(busyId) || loading} onClick={() => void updateStatus(customer)}>
                  <Icon size={15} aria-hidden="true" />
                  {busyId === customer.id ? "…" : active ? copy.lock : copy.restore}
                </button>
              </td>
            </tr>;
          })}</tbody>
        </table>}
      </DirectoryPanel>}
    {selected && <CustomerDetails key={selected.id} id={selected.id} name={selected.full_name} locale={locale} onClose={() => setSelected(null)} />}
  </main>;
}
