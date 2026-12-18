import { getSessionFromReq } from "../lib/session.js";
import { createSupabaseAdmin } from "../lib/supabase.js";
import { validateSidePieces } from "../packages/rules/slots.js";

export default async function handler(req, res) {
  const session = getSessionFromReq(req);
  if (!session) return res.status(401).json({ error: "unauthorized" });

  const db = createSupabaseAdmin();

  if (req.method === "GET") {
    const slots = await db.listSlots(session.sub);
    const roster = await db.getActiveRoster(session.sub);
    return res.status(200).json({ ok: true, slots, roster });
  }

  if (req.method === "POST") {
    const { side, slotIndex, ability, pieces } = req.body || {};
    if (!["w", "b"].includes(side) || ![0, 1, 2, 3, 4].includes(slotIndex)) {
      return res.status(400).json({ ok: false, error: "invalid_slot" });
    }
    const check = validateSidePieces(side, ability || "none", pieces || []);
    if (!check.ok) return res.status(400).json({ ok: false, error: check.error });

    const slot = await db.saveSlot({
      playerId: session.sub,
      side,
      slotIndex,
      ability: ability || "none",
      pieces: pieces || [],
    });
    return res.status(200).json({ ok: true, slot });
  }

  return res.status(405).json({ error: "method_not_allowed" });
}
