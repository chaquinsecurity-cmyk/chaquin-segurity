import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LeadsBoard } from "@/components/leads-board";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { listLeads, toLeadListItem } from "@/lib/leads";

export const metadata: Metadata = {
  title: "Clientes",
  robots: { index: false, follow: false },
};

async function AdminContent() {
  await connection();
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const leads = await listLeads();
  return (
    <LeadsBoard
      leads={leads.map(toLeadListItem)}
      canManage={canManageOps(session)}
    />
  );
}

async function AdminHeading() {
  await connection();
  const t = getDictionary(await getRequestLocale());
  return (
    <h1 className="font-display text-3xl font-medium tracking-tight text-zinc-900 sm:text-4xl">
      {t.admin.leadsTitle}
    </h1>
  );
}

export default function AdminPage() {
  return (
    <main className="flex flex-1 flex-col bg-white text-zinc-900">
      <div className="flex w-full flex-col gap-8 px-4 py-8 sm:px-10 sm:py-12">
        <Suspense fallback={null}>
          <AdminHeading />
        </Suspense>
        <Suspense
          fallback={<p className="text-left text-sm text-zinc-400">…</p>}
        >
          <AdminContent />
        </Suspense>
      </div>
    </main>
  );
}
