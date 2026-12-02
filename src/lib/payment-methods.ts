export const PAYMENT_METHODS = [
  "nequi",
  "bancolombia",
  "davivienda",
  "bbva",
  "breb",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  nequi: "Nequi",
  bancolombia: "Bancolombia",
  davivienda: "Davivienda",
  bbva: "BBVA",
  breb: "Bre-B",
};

export function isPaymentMethod(value: string): value is PaymentMethod {
  return PAYMENT_METHODS.includes(value as PaymentMethod);
}

export type PaymentGatewayTheme = {
  background: string;
  surface: string;
  accent: string;
  text: string;
  muted: string;
  buttonText: string;
};

export const PAYMENT_GATEWAY_THEME: Record<PaymentMethod, PaymentGatewayTheme> = {
  nequi: {
    background: "#140014",
    surface: "#2a0028",
    accent: "#DA0081",
    text: "#ffffff",
    muted: "#e8b3d4",
    buttonText: "#ffffff",
  },
  bancolombia: {
    background: "#111111",
    surface: "#1c1c1c",
    accent: "#FDDA24",
    text: "#ffffff",
    muted: "#cfcfcf",
    buttonText: "#111111",
  },
  davivienda: {
    background: "#7a0e1c",
    surface: "#9c1426",
    accent: "#ffffff",
    text: "#ffffff",
    muted: "#ffd6dc",
    buttonText: "#7a0e1c",
  },
  bbva: {
    background: "#072146",
    surface: "#0a3164",
    accent: "#2DCCCD",
    text: "#ffffff",
    muted: "#b8d4e8",
    buttonText: "#072146",
  },
  breb: {
    background: "#0B3D2E",
    surface: "#12563f",
    accent: "#C6F25A",
    text: "#ffffff",
    muted: "#d5e8d0",
    buttonText: "#0B3D2E",
  },
};
