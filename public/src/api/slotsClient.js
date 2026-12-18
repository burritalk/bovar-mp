export async function fetchCloudState() {
  const res = await fetch("/api/slots", { credentials: "include" });
  if (!res.ok) throw new Error("slots_fetch_failed");
  return res.json();
}

export async function saveCloudSlot(payload) {
  const res = await fetch("/api/slots", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || "slot_save_failed");
  return data.slot;
}

export async function saveCloudRoster(payload) {
  const res = await fetch("/api/roster", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || "roster_save_failed");
  return data.roster;
}
