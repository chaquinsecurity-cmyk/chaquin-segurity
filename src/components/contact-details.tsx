import { companyContact } from "@/lib/company";

type ContactDetailsProps = {
  emailLabel: string;
  whatsappLabel: string;
  message?: string;
  className?: string;
};

export function ContactDetails({
  emailLabel,
  whatsappLabel,
  message,
  className,
}: ContactDetailsProps) {
  const contact = companyContact({
    subject: "CHAQUÍN SECURITY",
    message,
  });

  return (
    <ul className={className ?? "flex flex-col gap-4"}>
      <li className="flex flex-col gap-1">
        <span className="text-xs font-medium tracking-[0.28em] text-muted uppercase">
          {emailLabel}
        </span>
        <a
          href={contact.emailHref}
          className="text-sm text-foreground transition-colors hover:text-accent"
        >
          {contact.email}
        </a>
      </li>
      <li className="flex flex-col gap-1">
        <span className="text-xs font-medium tracking-[0.28em] text-muted uppercase">
          {whatsappLabel}
        </span>
        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-foreground transition-colors hover:text-accent"
        >
          {contact.whatsapp}
        </a>
      </li>
    </ul>
  );
}
