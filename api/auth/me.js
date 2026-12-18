import { getSessionFromReq } from "../../lib/session.js";
import { createSupabaseAdmin } from "../../lib/supabase.js";

export default async function handler(req, res) {
  const session = getSessionFromReq(req);
  if (!session) return res.status(401).json({ authenticated: false });

  const db = createSupabaseAdmin();
  const player = await db.findPlayerById(session.sub);
  const user = player || { id: session.sub, username: session.username, elo: session.elo };
  return res.status(200).json({ authenticated: true, user });
}
