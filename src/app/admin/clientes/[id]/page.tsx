import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientFileView } from "@/components/client-file-view";
import { getAdminSession } from "@/lib/admin-auth";
import { getClientFile } from "@/lib/client-file";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Cliente",
  robots: { index: false, follow: false },
};

function parseLeadId(value: string): number | null {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) return null;
  return id;
}

async function FileContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  if (!(await getAdminSession())) redirect("/admin/login");

  const { id } = await params;
  const leadId = parseLeadId(id);
  if (leadId === null) notFound();

  const file = await getClientFile(leadId);
  if (!file) notFound();

  const locale = await getRequestLocale();
  const t = getDictionary(locale);

  return <ClientFileView file={file} t={t} locale={locale} />;
}

export default function ClientFilePage({
  params,
}: PageProps<"/admin/clientes/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-white text-zinc-900">
      <div className="flex w-full flex-col px-6 py-10 sm:px-10 sm:py-12">
        <Suspense fallback={<p className="text-sm text-zinc-400">…</p>}>
          <FileContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
