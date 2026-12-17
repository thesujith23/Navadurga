// Shared admin session helpers. Used by the admin API, billing API, and local server.
import { scryptSync, timingSafeEqual, createHmac } from "node:crypto";

export const COOKIE = "nd_admin";
export const MAX_AGE = 8 * 60 * 60;

export const sign = v => createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(v).digest("base64url");

export const makeToken = user => {
  const payload = Buffer.from(JSON.stringify({ u: user, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return payload + "." + sign(payload);
};

export const checkToken = token => {
  if (!token || !process.env.ADMIN_SESSION_SECRET) return null;
  const [payload, mac] = String(token).split(".");
  if (!payload || !mac) return null;
  const want = sign(payload);
  if (mac.length !== want.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
};

export const cookies = req =>
  Object.fromEntries((req.headers.cookie || "").split(";").map(p => p.trim().split("=")).filter(p => p[0])
    .map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));

export const passwordOk = (password, stored) => {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const want = Buffer.from(parts[2], "hex");
  const got = scryptSync(String(password || ""), Buffer.from(parts[1], "hex"), want.length);
  return want.length === got.length && timingSafeEqual(want, got);
};
