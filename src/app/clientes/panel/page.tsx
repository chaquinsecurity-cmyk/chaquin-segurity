import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientChrome } from "@/components/client-chrome";
import { ClientPanel } from "@/components/client-panel";
import { LogoutForm } from "@/components/session-actions";
import { listCallContacts } from "@/lib/call-contacts";
import { listClientCameras, toCameraFeed } from "@/lib/client-portal";
import { getClientSession } from "@/lib/client-session";
import { getClientSupport } from "@/lib/client-support";

export const metadata: Metadata = {
  title: "Clientes",
  robots: { index: false, follow: false },
};

async function PanelContent() {
  await connection();
  const session = await getClientSession();
  if (!session) redirect("/clientes/login");

  const cameras = toCameraFeed(await listClientCameras(session.id));
  const contacts = session.lead_id
    ? await listCallContacts(session.lead_id)
    : [];

  return (
    <ClientChrome action={<LogoutForm action="/api/client/logout" />}>
      <main className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:h-[calc(100dvh-4.25rem-env(safe-area-inset-top,0px))] sm:overflow-hidden sm:px-6">
        <ClientPanel
          clientName={session.name}
          cameras={cameras}
          support={getClientSupport()}
          contacts={contacts}
        />
      </main>
    </ClientChrome>
  );
}

export default function ClientPanelPage() {
  return (
    <Suspense fallback={null}>
      <PanelContent />
    </Suspense>
  );
}
