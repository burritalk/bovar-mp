export function createSupabaseAdmin() {
  const baseUrl = process.env.SUPABASE_URL.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;

  async function request(path, { method = "GET", body, prefer } = {}) {
    const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error(data?.message || `Supabase error ${res.status}`);
    return data;
  }

  return {
    async findPlayerByUsername(username) {
      const q = encodeURIComponent(username.toLowerCase());
      const rows = await request(
        `bovar_players?username=eq.${q}&select=id,username,password_hash,elo,bot_verified&limit=1`
      );
      return rows?.[0] || null;
    },
    async findPlayerById(id) {
      const q = encodeURIComponent(id);
      const rows = await request(`bovar_players?id=eq.${q}&select=id,username,elo,bot_verified&limit=1`);
      return rows?.[0] || null;
    },
    async createPlayer({ username, passwordHash, elo = 1200 }) {
      const rows = await request("bovar_players", {
        method: "POST",
        prefer: "return=representation",
        body: {
          username: username.toLowerCase(),
          password_hash: passwordHash,
          elo,
          bot_verified: true,
        },
      });
      return rows[0];
    },
    async listSlots(playerId) {
      const q = encodeURIComponent(playerId);
      return request(`bovar_army_slots?player_id=eq.${q}&select=side,slot_index,ability,pieces,updated_at`);
    },
    async saveSlot({ playerId, side, slotIndex, ability, pieces }) {
      const rows = await request("bovar_army_slots?on_conflict=player_id,side,slot_index", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: {
          player_id: playerId,
          side,
          slot_index: slotIndex,
          ability,
          pieces,
          updated_at: new Date().toISOString(),
        },
      });
      return rows[0];
    },
    async getActiveRoster(playerId) {
      const q = encodeURIComponent(playerId);
      const rows = await request(
        `bovar_active_roster?player_id=eq.${q}&select=board,abilities,evo_piece_id,updated_at&limit=1`
      );
      return rows?.[0] || null;
    },
    async saveActiveRoster({ playerId, board, abilities, evoPieceId }) {
      const rows = await request("bovar_active_roster?on_conflict=player_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: {
          player_id: playerId,
          board,
          abilities,
          evo_piece_id: evoPieceId,
          updated_at: new Date().toISOString(),
        },
      });
      return rows[0];
    },
  };
}
