export async function verifyWithBot(payload) {
  const url = process.env.BOT_VERIFY_URL;
  const secret = process.env.BOT_SHARED_SECRET;
  if (!url || !secret) return { ok: false, error: "bot_not_configured" };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Bot-Secret": secret,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return { ok: false, error: "bot_unreachable" };
  return res.json();
}
