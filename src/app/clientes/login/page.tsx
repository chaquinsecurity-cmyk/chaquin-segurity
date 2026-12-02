import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientChrome } from "@/components/client-chrome";
import { ClientLoginForm } from "@/components/client-login-form";
import { LocaleLoading } from "@/components/locale-provider";
import { BackHomeButton } from "@/components/session-actions";
import { getClientSession } from "@/lib/client-session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";

export const metadata: Metadata = {
  title: "Clientes",
  robots: { index: false, follow: false },
};

async function LoginContent() {
  await connection();
  const session = await getClientSession();
  if (session) redirect("/clientes/panel");
  const t = getDictionary(await getRequestLocale());

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <p className="text-xs font-medium tracking-[0.38em] text-accent uppercase">
          {t.client.eyebrow}
        </p>
        <h1 className="mt-3 font-display text-3xl font-medium sm:text-4xl">
          {t.client.loginTitle}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">{t.client.loginBody}</p>
      </div>
      <ClientLoginForm />
    </div>
  );
}

export default function ClientLoginPage() {
  return (
    <Suspense fallback={null}>
      <ClientChrome action={<BackHomeButton />}>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-12 sm:px-8">
          <Suspense fallback={<LocaleLoading />}>
            <LoginContent />
          </Suspense>
        </main>
      </ClientChrome>
    </Suspense>
  );
}
