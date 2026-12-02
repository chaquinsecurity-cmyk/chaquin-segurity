"use client";

import { useState } from "react";
import { useI18n } from "@/components/locale-provider";
import type { ClientAccount } from "@/lib/client-portal";
import type { LeadListItem } from "@/lib/lead-status";
import type { StaffUser } from "@/lib/staff";

const fieldClass =
  "h-10 rounded-sm border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900";

export function TeamBoard({
  staff: initialStaff,
  portalUsers: initialUsers,
  leads,
}: {
  staff: StaffUser[];
  portalUsers: ClientAccount[];
  leads: LeadListItem[];
}) {
  const { t } = useI18n();
  const copy = t.admin.ops;
  const [staff, setStaff] = useState(initialStaff);
  const [users, setUsers] = useState(initialUsers);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createStaffUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          password: String(data.get("password") ?? ""),
          role: String(data.get("role") ?? "supervisor"),
        }),
      });
      const payload = (await response.json()) as {
        staff?: StaffUser;
        error?: string;
      };
      if (!response.ok || !payload.staff) {
        setError(payload.error === "email" ? copy.emailTaken : copy.invalid);
        return;
      }
      setStaff((rows) => [...rows, payload.staff as StaffUser]);
      setNotice(copy.created);
      event.currentTarget.reset();
    } finally {
      setBusy(false);
    }
  }

  async function createPortal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/portal-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          password: String(data.get("password") ?? ""),
          lead_id: Number(data.get("lead_id")),
        }),
      });
      const payload = (await response.json()) as {
        user?: ClientAccount;
        error?: string;
      };
      if (!response.ok || !payload.user) {
        setError(payload.error === "email" ? copy.emailTaken : copy.invalid);
        return;
      }
      setUsers((rows) => [...rows, payload.user as ClientAccount]);
      setNotice(copy.created);
      event.currentTarget.reset();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      {notice ? <p className="text-sm text-emerald-700">{notice}</p> : null}
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.staff}
        </h2>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={createStaffUser}>
          <input name="name" required placeholder={t.admin.colName} className={fieldClass} />
          <input name="email" type="email" required placeholder={t.admin.colEmail} className={fieldClass} />
          <input
            name="password"
            type="password"
            required
            minLength={6}
            placeholder={copy.password}
            className={fieldClass}
          />
          <select name="role" className={fieldClass} defaultValue="supervisor">
            <option value="supervisor">{copy.roleSupervisor}</option>
            <option value="admin">{copy.roleAdmin}</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-sm bg-zinc-900 px-4 text-xs font-semibold tracking-wide text-white uppercase"
          >
            {copy.createStaff}
          </button>
        </form>
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {staff.map((person) => (
            <li key={person.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
              <span className="font-medium text-zinc-900">{person.name}</span>
              <span className="text-zinc-500">{person.email}</span>
              <span className="text-xs tracking-[0.14em] text-zinc-400 uppercase">
                {person.role === "supervisor" ? copy.roleSupervisor : copy.roleAdmin}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-[0.28em] text-zinc-400 uppercase">
          {copy.portalUsers}
        </h2>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={createPortal}>
          <input name="name" required placeholder={t.admin.colName} className={fieldClass} />
          <input name="email" type="email" required placeholder={t.admin.colEmail} className={fieldClass} />
          <input
            name="password"
            type="password"
            required
            minLength={6}
            placeholder={copy.password}
            className={fieldClass}
          />
          <select name="lead_id" required className={fieldClass} defaultValue="">
            <option value="" disabled>
              {copy.chooseClient}
            </option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-sm bg-zinc-900 px-4 text-xs font-semibold tracking-wide text-white uppercase"
          >
            {copy.createPortal}
          </button>
        </form>
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {users.map((user) => (
            <li key={user.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
              <span className="font-medium text-zinc-900">{user.name}</span>
              <span className="text-zinc-500">{user.email}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
