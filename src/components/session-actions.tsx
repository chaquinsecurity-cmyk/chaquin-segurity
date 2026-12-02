"use client";

import { useI18n } from "@/components/locale-provider";

const buttonClass =
  "inline-flex h-11 items-center rounded-sm border border-border bg-surface px-3 text-xs font-semibold tracking-wide text-foreground uppercase hover:border-accent sm:h-9";

const ghostClass =
  "inline-flex h-11 items-center px-2 text-xs font-medium tracking-wide text-zinc-500 uppercase transition-colors hover:text-zinc-900 sm:h-9";

export function LogoutForm({
  action,
  variant = "solid",
}: {
  action: string;
  variant?: "solid" | "ghost";
}) {
  const { t } = useI18n();
  return (
    <form action={action} method="post">
      <button
        type="submit"
        className={variant === "ghost" ? ghostClass : buttonClass}
      >
        {t.common.logout}
      </button>
    </form>
  );
}

export function BackHomeButton() {
  const { locale, t } = useI18n();
  return (
    <a href={`/${locale}`} className={buttonClass}>
      {t.common.backHome}
    </a>
  );
}
