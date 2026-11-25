export function getRequestOrigin(request) {
  const internal = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || internal.host;
  const protocol = request.headers.get("x-forwarded-proto") || internal.protocol.slice(0, -1);
  const publicUrl = new URL(protocol + "://" + host);
  if (!["http:", "https:"].includes(publicUrl.protocol) || publicUrl.username || publicUrl.password || publicUrl.host !== host) {
    throw new Error("Invalid request origin");
  }
  return publicUrl.origin;
}
