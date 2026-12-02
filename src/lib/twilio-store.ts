import { deleteSetting, getSettings, setSetting } from "@/lib/app-settings";

export type TwilioConfig = {
  sid: string;
  token: string;
  from: string;
};

function envTwilio(): TwilioConfig {
  return {
    sid: process.env.TWILIO_ACCOUNT_SID?.trim() ?? "",
    token: process.env.TWILIO_AUTH_TOKEN?.trim() ?? "",
    from: process.env.TWILIO_FROM_NUMBER?.trim() ?? "",
  };
}

export async function getTwilioConfig(): Promise<TwilioConfig> {
  const env = envTwilio();
  if (env.sid && env.token && env.from) return env;
  const stored = await getSettings(["twilio_sid", "twilio_token", "twilio_from"]);
  return {
    sid: env.sid || stored.twilio_sid || "",
    token: env.token || stored.twilio_token || "",
    from: env.from || stored.twilio_from || "",
  };
}

export async function isSmsConfigured() {
  const config = await getTwilioConfig();
  return Boolean(config.sid && config.token && config.from);
}

export async function saveTwilioConfig(input: TwilioConfig) {
  await setSetting("twilio_sid", input.sid);
  await setSetting("twilio_token", input.token);
  await setSetting("twilio_from", input.from);
}

export async function clearStoredTwilio() {
  await deleteSetting("twilio_sid");
  await deleteSetting("twilio_token");
  await deleteSetting("twilio_from");
}
