const KEY = "bovar_user_cache_v1";
export const readCachedUser = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
};
export const writeCachedUser = (u) => {
  if (!u) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify(u));
};
