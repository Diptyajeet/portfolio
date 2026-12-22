/**
 * The admin only exists under `npm run dev` on your own computer.
 * Host and Origin are checked so other websites open in your browser can't call it.
 */
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

export const adminEnabled = process.env.NODE_ENV === "development";

export function isAllowed(req: Request) {
  if (!adminEnabled) return false;
  const host = req.headers.get("host") ?? "";
  if (!LOCAL.test(host)) return false;
  const origin = req.headers.get("origin");
  if (origin) return origin === `http://${host}`;
  return req.method === "GET";
}
