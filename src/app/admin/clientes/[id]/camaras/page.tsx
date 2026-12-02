import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminCamerasView } from "@/components/admin-cameras-view";
import { CallSheet } from "@/components/call-sheet";
import { CircuitOps } from "@/components/circuit-ops";
import { LocaleLoading } from "@/components/locale-provider";
import { getAdminSession } from "@/lib/admin-auth";
import { listCallContacts } from "@/lib/call-contacts";
import { listSiteCameras } from "@/lib/cameras";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { listAccessGrants, listIncidents } from "@/lib/incidents";
import { getLeadById } from "@/lib/leads";

export const metadata: Metadata = {
  title: "Cameras",
  robots: { index: false, follow: false },
};

function parseLeadId(value: string): number | null {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) return null;
  return id;
}

async function CamerasContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  if (!(await getAdminSession())) redirect("/admin/login");

  const { id } = await params;
  const leadId = parseLeadId(id);
  if (leadId === null) notFound();

  const lead = await getLeadById(leadId);
  if (!lead) notFound();

  const [cameras, contacts, incidents, grants] = await Promise.all([
    listSiteCameras(leadId),
    listCallContacts(leadId),
    listIncidents(leadId),
    listAccessGrants(leadId),
  ]);
  const t = getDictionary(await getRequestLocale());

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
            {t.admin.clientEyebrow}
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium sm:text-3xl">
            {lead.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CallSheet contacts={contacts} variant="dark" />
          <a
            href={`/admin/clientes/${lead.id}`}
            className="inline-flex h-10 w-fit items-center rounded-sm border border-border bg-surface px-4 text-xs font-semibold tracking-wide text-foreground uppercase hover:border-accent"
          >
            {t.admin.file.toFile}
          </a>
        </div>
      </div>
      <AdminCamerasView cameras={cameras} leadId={lead.id} />
      <CircuitOps leadId={lead.id} incidents={incidents} grants={grants} />
    </div>
  );
}

export default function CamerasPage({
  params,
}: PageProps<"/admin/clientes/[id]/camaras">) {
  return (
    <main className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto overscroll-contain bg-[#0c2318] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] text-[#eef6f0] sm:h-[calc(100dvh-4.25rem-env(safe-area-inset-top,0px))] sm:overflow-hidden sm:px-6">
      <Suspense
        fallback={<LocaleLoading />}
      >
        <CamerasContent params={params} />
      </Suspense>
    </main>
  );
}
