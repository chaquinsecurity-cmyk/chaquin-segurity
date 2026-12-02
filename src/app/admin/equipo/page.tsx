import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TeamBoard } from "@/components/team-board";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { listPortalUsers } from "@/lib/client-portal";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { listLeads, toLeadListItem } from "@/lib/leads";
import { listStaff } from "@/lib/staff";

export const metadata: Metadata = {
  title: "Equipo",
  robots: { index: false, follow: false },
};

async function TeamContent() {
  await connection();
  const session = await getAdminSession();
  if (!session) redirect("/control");
  if (!canManageOps(session)) redirect("/admin");
  const locale = await getRequestLocale();
  const t = getDictionary(locale);
  const [staff, portalUsers, leads] = await Promise.all([
    listStaff(),
    listPortalUsers(),
    listLeads(),
  ]);
  return (
    <>
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight text-zinc-900 sm:text-4xl">
          {t.admin.ops.teamTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-500">{t.admin.ops.teamBody}</p>
      </div>
      <TeamBoard
        staff={staff}
        portalUsers={portalUsers}
        leads={leads.map(toLeadListItem)}
      />
    </>
  );
}

export default function TeamPage() {
  return (
    <main className="flex flex-1 flex-col bg-white text-zinc-900">
      <div className="flex w-full flex-col gap-8 px-4 py-8 sm:px-10 sm:py-12">
        <Suspense fallback={<p className="text-sm text-zinc-400">…</p>}>
          <TeamContent />
        </Suspense>
      </div>
    </main>
  );
}
