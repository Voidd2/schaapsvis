import type { ReactNode } from "react";
import { AdminNavigation } from "@/components/account/AdminNavigation";

import styles from "@/components/account/AdminWorkspace.module.css";

export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <div className={styles.workspace}>
    <AdminNavigation locale={locale} />
    <div id="inhoud" tabIndex={-1} className={styles.content}>{children}</div>
  </div>;
}
