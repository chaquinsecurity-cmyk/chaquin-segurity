import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin-login-form";
import { LocaleLoading } from "@/components/locale-provider";
import { getAdminSession, isDemoAdminAuth } from "@/lib/admin-auth";
import { DEMO_ADMIN_PASSWORD } from "@/lib/admin-demo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { countStaff } from "@/lib/staff";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

async function LoginContent() {
  await connection();
  if (await getAdminSession()) redirect("/admin");
  const t = getDictionary(await getRequestLocale());
  const canRegister = (await countStaff()) === 0;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
          {t.admin.team}
        </p>
        <h1 className="mt-3 font-display text-3xl font-medium sm:text-4xl">
          {t.admin.loginTitle}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">{t.admin.loginBody}</p>
      </div>
      <AdminLoginForm
        canRegister={canRegister}
        demoPassword={isDemoAdminAuth() ? DEMO_ADMIN_PASSWORD : null}
      />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center bg-white px-4 py-12 text-zinc-900 sm:px-8">
      <Suspense
        fallback={<LocaleLoading />}
      >
        <LoginContent />
      </Suspense>
    </main>
  );
}
