import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";
import { Readable, Transform } from "node:stream";
import { ApiError } from "../../lib/api/errors.js";

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
]) blocked.addSubnet(network, prefix);
for (const [network, prefix] of [
  ["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20],
]) blocked.addSubnet(network, prefix, "ipv6");
const globalIPv6 = new BlockList();
globalIPv6.addSubnet("2000::", 3, "ipv6");

export function normalizeProviderEndpoint(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || /[?#]/.test(url.href))
    throw new Error("Endpoint harus berupa URL HTTPS publik tanpa query atau fragmen.");
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(hostname) ? !publicAddress(hostname) : !hostname.includes("."))
    throw new Error("Endpoint harus menggunakan alamat publik.");
  return url.href.replace(/\/+$/, "");
}

function publicAddress(address) {
  const version = isIP(address);
  return version === 4 ? !blocked.check(address, "ipv4") :
    version === 6 && globalIPv6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}

function abortableLookup(hostname, resolve, signal) {
  if (!signal) return resolve(hostname, { all: true });
  signal.throwIfAborted();
  return new Promise((done, fail) => {
    const abort = () => fail(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    Promise.resolve().then(() => resolve(hostname, { all: true })).then(done, fail)
      .finally(() => signal.removeEventListener("abort", abort));
  });
}

export function providerRequest(value, options, dependencies) {
  return publicHttpsRequest(normalizeProviderEndpoint(value), { ...options, method: "POST", rejectRedirect: true }, dependencies);
}

export async function publicHttpsRequest(value, {
  signal, headers, body, method = "GET", rejectRedirect = false, maxBytes = 2 * 1024 * 1024,
} = {}, { resolve = lookup, connect = request } = {}) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || (method === "GET" && url.port))
    throw new ApiError(422, "AI_ENDPOINT_NOT_PUBLIC", "Gunakan alamat HTTPS publik.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses;
  try {
    addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await abortableLookup(host, resolve, signal);
  } catch (error) {
    signal?.throwIfAborted();
    throw new TypeError("DNS provider tidak tersedia.", { cause: error });
  }
  signal?.throwIfAborted();
  if (!addresses.length) throw new TypeError("DNS provider tidak tersedia.");
  if (addresses.some(({ address, family }) => isIP(address) !== family || !publicAddress(address)))
    throw new ApiError(422, "AI_ENDPOINT_NOT_PUBLIC", "Endpoint AI harus mengarah ke alamat HTTPS publik.");

  const selected = addresses.find(({ family }) => family === 4) ?? addresses[0];
  return new Promise((resolveResponse, reject) => {
    const outgoing = connect(url, {
      method, headers, signal, agent: false, autoSelectFamily: false,
      family: selected.family, rejectUnauthorized: true,
      lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, [selected]);
        else callback(null, selected.address, selected.family);
      },
    }, incoming => {
      const status = incoming.statusCode;
      if (rejectRedirect && status >= 300 && status < 400) {
        incoming.destroy();
        reject(new ApiError(422, "AI_ENDPOINT_REDIRECT", "Endpoint AI mengalihkan permintaan. Gunakan URL tujuan langsung."));
        return;
      }
      if (status < 200 || status > 599) {
        incoming.destroy();
        reject(new TypeError("Respons provider tidak valid."));
        return;
      }
      if (!((status >= 200 && status < 300) && ![204, 205].includes(status))) {
        incoming.destroy();
        const location = incoming.headers.location;
        resolveResponse(new Response(null, { status, headers: location ? { Location: location } : undefined }));
        return;
      }
      let size = 0;
      const limited = new Transform({
        transform(chunk, _encoding, callback) {
          size += chunk.length;
          if (size > maxBytes) {
            incoming.destroy();
            callback(new ApiError(503, "AI_RESPONSE_TOO_LARGE", "Respons penyedia AI terlalu besar."));
          } else callback(null, chunk);
        },
      });
      incoming.once("error", error => limited.destroy(new TypeError("Respons provider terputus.", { cause: error })));
      limited.once("close", () => incoming.destroy());
      incoming.pipe(limited);
      const contentType = incoming.headers["content-type"];
      resolveResponse(new Response(Readable.toWeb(limited), {
        status, headers: contentType ? { "Content-Type": contentType } : undefined,
      }));
    });
    outgoing.once("error", error => reject(new TypeError("Koneksi provider gagal.", { cause: error })));
    outgoing.end(body);
  });
}
