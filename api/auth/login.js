import { verifyTurnstile } from "../../lib/turnstile.js";
import { verifyWithBot } from "../../lib/botVerify.js";
import { createSessionToken, setSessionCookie, verifyPassword } from "../../lib/session.js";
import { createSupabaseAdmin } from "../../lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });

  const { username, password, turnstileToken } = req.body || {};
  const cleanName = String(username || "").trim().toLowerCase();
  if (cleanName.length < 3 || !password) {
    return res.status(400).json({ ok: false, error: "invalid_credentials" });
  }

  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || "";
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return res.status(403).json({ ok: false, error: "cloudflare_check_failed" });
  }

  const botResult = await verifyWithBot({ mode: "login", username: cleanName, ip });
  if (!botResult?.ok) {
    return res.status(401).json({ ok: false, error: botResult?.error || "bot_rejected" });
  }

  const db = createSupabaseAdmin();
  const player = await db.findPlayerByUsername(cleanName);
  if (!player || !verifyPassword(password, player.password_hash)) {
    return res.status(401).json({ ok: false, error: "wrong_credentials" });
  }

  const user = { id: player.id, username: player.username, elo: player.elo };
  setSessionCookie(res, createSessionToken(user));
  return res.status(200).json({ ok: true, user });
}
