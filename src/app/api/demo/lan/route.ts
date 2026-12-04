import net from "node:net";
import os from "node:os";
import { connection } from "next/server";

const HTTPS_PORT = Number(process.env.LAN_HTTPS_PORT || 3443);

function isPortOpen(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" }, () => {
      socket.end();
      resolve(true);
    });
    socket.setTimeout(400);
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => resolve(false));
  });
}

export async function GET() {
  await connection();
  const ips: string[] = [];
  try {
    for (const addrs of Object.values(os.networkInterfaces())) {
      for (const addr of addrs ?? []) {
        if (addr.family === "IPv4" && !addr.internal) ips.push(addr.address);
      }
    }
  } catch {
    // Sandbox or restricted host: the page still works on localhost.
  }
  const httpsReady = await isPortOpen(HTTPS_PORT);
  return Response.json({
    ips,
    httpsPort: httpsReady ? HTTPS_PORT : null,
  });
}
