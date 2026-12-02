import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PaymentsOverview } from "@/components/payments-overview";
import { getAdminSession } from "@/lib/admin-auth";
import { listPaymentOverview } from "@/lib/client-file";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Pagos",
  robots: { index: false, follow: false },
};

async function PaymentsContent() {
  await connection();
  if (!(await getAdminSession())) redirect("/admin/login");
  const locale = await getRequestLocale();
  const t = getDictionary(locale);
  const payments = await listPaymentOverview();
  return (
    <>
      <h1 className="font-display text-3xl font-medium tracking-tight text-zinc-900 sm:text-4xl">
        {t.admin.ops.paymentsTitle}
      </h1>
      <PaymentsOverview payments={payments} t={t} locale={locale} />
    </>
  );
}

export default function PaymentsPage() {
  return (
    <main className="flex flex-1 flex-col bg-white text-zinc-900">
      <div className="flex w-full flex-col gap-8 px-4 py-8 sm:px-10 sm:py-12">
        <Suspense fallback={<p className="text-sm text-zinc-400">…</p>}>
          <PaymentsContent />
        </Suspense>
      </div>
    </main>
  );
}
