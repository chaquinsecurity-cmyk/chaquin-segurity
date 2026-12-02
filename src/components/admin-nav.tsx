import Link from "next/link";
import type { AdminSession } from "@/lib/admin-auth";
import { canManageOps } from "@/lib/admin-auth";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function AdminNav({
  session,
  t,
}: {
  session: AdminSession;
  t: Dictionary;
}) {
  const linkClass =
    "rounded-sm px-3 py-2 text-xs font-semibold tracking-wide uppercase text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900";
  return (
    <nav className="flex flex-wrap items-center gap-1" aria-label={t.admin.badge}>
      <Link href="/admin" className={linkClass}>
        {t.admin.navClients}
      </Link>
      <Link href="/admin/pagos" className={linkClass}>
        {t.admin.navPayments}
      </Link>
      {canManageOps(session) ? (
        <Link href="/admin/equipo" className={linkClass}>
          {t.admin.navTeam}
        </Link>
      ) : null}
      <span className="hidden px-2 text-[10px] tracking-[0.18em] text-zinc-400 uppercase sm:inline">
        {session.role === "supervisor"
          ? t.admin.ops.roleSupervisor
          : session.role === "admin"
            ? t.admin.ops.roleAdmin
            : t.admin.badge}
      </span>
    </nav>
  );
}
