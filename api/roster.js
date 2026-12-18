import { getSessionFromReq } from "../lib/session.js";
import { createSupabaseAdmin } from "../lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const session = getSessionFromReq(req);
  if (!session) return res.status(401).json({ error: "unauthorized" });

  const { board, abilities, evoPieceId } = req.body || {};
  const db = createSupabaseAdmin();
  const roster = await db.saveActiveRoster({
    playerId: session.sub,
    board,
    abilities: abilities || { w: "none", b: "none" },
    evoPieceId: evoPieceId || { w: null, b: null },
  });
  return res.status(200).json({ ok: true, roster });
}
