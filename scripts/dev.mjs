import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import concurrently from "concurrently";

const args = process.argv.slice(2);
const { values } = parseArgs({
  args,
  options: { port: { type: "string", short: "p" } },
  strict: false,
});
const port = Number(values.port ?? process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Port pengembangan harus antara 1 dan 65535.");
}

const tunnel = spawn(
  "cloudflared",
  ["tunnel", "--url", "http://127.0.0.1:" + port],
  { stdio: ["ignore", "ignore", "pipe"], windowsHide: true },
);
const logs = createInterface({ input: tunnel.stderr });
const closed = new Promise(resolve => tunnel.once("close", resolve));
let stopping = false;
function stopTunnel() {
  stopping = true;
  tunnel.kill();
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.once(signal, stopTunnel);
}

const origin = new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error("Cloudflare Tunnel belum mengembalikan URL.")), 45000);
  tunnel.once("error", error => {
    clearTimeout(timeout);
    reject(new Error("Cloudflare Tunnel gagal dimulai. Pastikan cloudflared ada di PATH.", { cause: error }));
  });
  tunnel.once("close", () => {
    clearTimeout(timeout);
    reject(new Error("Cloudflare Tunnel berhenti sebelum URL tersedia."));
  });
  logs.on("line", line => {
    const url = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i)?.[0];
    if (url) {
      clearTimeout(timeout);
      resolve(url);
    } else if (/\b(?:ERR|WRN)\b/.test(line)) {
      console.error("[tunnel]", line);
    }
  });
});

try {
  const url = await origin;
  console.log("[tunnel] " + url);
  const { commands, result } = concurrently([
    { command: "npm:dev:web -- {@}", name: "web", env: { NOBNOB_DEV_TUNNEL_HOST: new URL(url).hostname, PORT: String(port) } },
  ], { killOthersOn: ["success", "failure"], successCondition: "first", additionalArguments: args });
  void closed.then(() => {
    if (stopping) return;
    console.error("[tunnel] Cloudflare Tunnel berhenti.");
    process.exitCode = 1;
    commands.forEach(command => command.kill());
  });
  await result;
} catch (error) {
  if (!stopping) {
    if (error instanceof Error) console.error("[dev]", error.message);
    process.exitCode = 1;
  }
} finally {
  stopTunnel();
}
