import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin-login-form";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { countStaff } from "@/lib/staff";

export const metadata: Metadata = {
  title: "Control — CHAQUÍN SECURITY",
  robots: { index: false, follow: false },
};

export default async function ControlPage() {
  await connection();
  const session = await getAdminSession();
  if (session && canManageOps(session)) redirect("/admin");
  if (session && session.role === "supervisor") redirect("/admin");

  const t = getDictionary(await getRequestLocale());
  const canRegister = (await countStaff()) === 0;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
      <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
        {t.admin.auth.controlBadge}
      </p>
      <h1 className="mt-3 font-display text-3xl font-medium sm:text-4xl">
        {t.admin.auth.controlTitle}
      </h1>
      <p className="mt-3 text-sm leading-6 text-white/70">
        {t.admin.auth.controlBody}
      </p>
      <div className="mt-8">
        <AdminLoginForm
          canRegister={canRegister}
          demoPassword={null}
          portal="control"
          redirectTo="/admin"
        />
      </div>
    </main>
  );
}
