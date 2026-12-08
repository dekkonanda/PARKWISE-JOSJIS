import { createClient } from "@supabase/supabase-js";

export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Konfigurasi Supabase belum lengkap.");
  return createClient(url, key, { auth: { persistSession: false } });
}
export function send(res, status, body) { res.status(status).json(body); }
export async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  return new Promise((resolve) => {
    let data = ""; req.on("data", c => data += c);
    req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
  });
}
export function deviceAuthorized(req) {
  const expected = process.env.DEVICE_API_KEY;
  const supplied = req.headers["x-device-key"] || req.query?.key;
  return !!expected && supplied === expected;
}
export async function adminAuthorized(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  return !error && data?.user?.email?.toLowerCase() === (process.env.ADMIN_EMAIL || "").toLowerCase();
}
