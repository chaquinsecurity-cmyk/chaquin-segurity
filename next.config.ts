import os from "node:os";
import type { NextConfig } from "next";
import { addAppIdentity } from "./src/lib/identity/add-app-identity";

function lanDevOrigins() {
  const origins = ["192.168.*.*", "10.*.*.*"];
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        origins.push(addr.address);
      }
    }
  }
  return origins;
}

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: lanDevOrigins(),
  cacheComponents: true,
  partialPrefetching: false,
  serverExternalPackages: [
    "@electric-sql/pglite",
    "pg",
    "pg-connection-string",
    "pgpass",
    "pg-types",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default addAppIdentity(nextConfig);
