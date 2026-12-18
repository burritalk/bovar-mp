import { setSessionCookie } from "../../lib/session.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  setSessionCookie(res, "", 0);
  return res.status(200).json({ ok: true });
}
