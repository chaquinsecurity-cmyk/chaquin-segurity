import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "certs");
const KEY = path.join(dir, "lan-key.pem");
const CERT = path.join(dir, "lan-cert.pem");
const CONF = path.join(dir, "lan-openssl.cnf");
const PORT = Number(process.env.LAN_HTTPS_PORT || 3443);
const TARGET = Number(process.env.LAN_HTTP_PORT || 3000);

function lanIps() {
  const ips = [];
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) ips.push(addr.address);
    }
  }
  return ips;
}

function ensureCert() {
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(KEY) && fs.existsSync(CERT)) return;

  const ips = lanIps();
  const alt = [
    "DNS.1 = localhost",
    "IP.1 = 127.0.0.1",
    ...ips.map((ip, i) => `IP.${i + 2} = ${ip}`),
  ].join("\n");

  fs.writeFileSync(
    CONF,
    `[req]
distinguished_name = req_distinguished_name
x509_extensions = v3_req
prompt = no
[req_distinguished_name]
CN = chaquin-lan
[v3_req]
subjectAltName = @alt_names
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth
[alt_names]
${alt}
`,
  );

  const result = spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-nodes",
      "-newkey",
      "rsa:2048",
      "-days",
      "365",
      "-keyout",
      KEY,
      "-out",
      CERT,
      "-config",
      CONF,
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) {
    throw new Error("No se pudo crear el certificado local.");
  }
}

function hopByHop(headers) {
  const next = { ...headers };
  delete next.connection;
  delete next["keep-alive"];
  delete next["proxy-connection"];
  delete next["transfer-encoding"];
  delete next.upgrade;
  next.host = `127.0.0.1:${TARGET}`;
  next["x-forwarded-proto"] = "https";
  return next;
}

ensureCert();

const server = https.createServer(
  {
    key: fs.readFileSync(KEY),
    cert: fs.readFileSync(CERT),
  },
  (req, res) => {
    const proxy = http.request(
      {
        hostname: "127.0.0.1",
        port: TARGET,
        path: req.url,
        method: req.method,
        headers: hopByHop(req.headers),
      },
      (up) => {
        res.writeHead(up.statusCode ?? 502, up.headers);
        up.pipe(res);
      },
    );
    proxy.on("error", () => {
      res.writeHead(502);
      res.end(`El servidor Next no está en el puerto ${TARGET}`);
    });
    req.pipe(proxy);
  },
);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`HTTPS LAN :${PORT} → http://127.0.0.1:${TARGET}`);
  for (const ip of lanIps()) {
    console.log(`  https://${ip}:${PORT}/demo/camara-celular`);
  }
});
