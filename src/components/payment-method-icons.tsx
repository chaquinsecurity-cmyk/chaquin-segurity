import type { PaymentMethod } from "@/lib/payment-methods";

function IconFrame({
  background,
  children,
}: {
  background: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-md text-white"
      style={{ background }}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

export function PaymentMethodIcon({ method }: { method: PaymentMethod }) {
  if (method === "nequi") {
    return (
      <IconFrame background="#200020">
        <svg viewBox="0 0 32 32" className="size-7">
          <circle cx="16" cy="16" r="11" fill="#DA0081" />
          <text
            x="16"
            y="21"
            textAnchor="middle"
            fill="white"
            fontSize="13"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            N
          </text>
        </svg>
      </IconFrame>
    );
  }

  if (method === "bancolombia") {
    return (
      <IconFrame background="#FDDA24">
        <svg viewBox="0 0 32 32" className="size-7">
          <circle cx="16" cy="16" r="10" fill="#1A1A1A" />
          <text
            x="16"
            y="20.5"
            textAnchor="middle"
            fill="#FDDA24"
            fontSize="11"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            B
          </text>
        </svg>
      </IconFrame>
    );
  }

  if (method === "davivienda") {
    return (
      <IconFrame background="#E31837">
        <svg viewBox="0 0 32 32" className="size-7">
          <path
            d="M16 6 26 14v12H6V14L16 6Z"
            fill="white"
          />
          <text
            x="16"
            y="22"
            textAnchor="middle"
            fill="#E31837"
            fontSize="10"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            D
          </text>
        </svg>
      </IconFrame>
    );
  }

  if (method === "bbva") {
    return (
      <IconFrame background="#072146">
        <svg viewBox="0 0 32 32" className="size-7">
          <rect x="5" y="10" width="22" height="12" rx="2" fill="#2DCCCD" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill="#072146"
            fontSize="7"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            BBVA
          </text>
        </svg>
      </IconFrame>
    );
  }

  return (
    <IconFrame background="#0B3D2E">
      <svg viewBox="0 0 32 32" className="size-7">
        <rect x="4" y="9" width="24" height="14" rx="3" fill="#C6F25A" />
        <text
          x="16"
          y="19"
          textAnchor="middle"
          fill="#0B3D2E"
          fontSize="7"
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          Bre-B
        </text>
      </svg>
    </IconFrame>
  );
}
