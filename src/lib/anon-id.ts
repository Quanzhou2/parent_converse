// Client-side identity for the MVP: a UUID held in localStorage.
// When real auth lands, we'll backfill anon_id → user_id in the DB.

const STORAGE_KEY = "jiange_anon_id";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // Fallback for older environments.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getOrCreateAnonId(): string {
  if (typeof window === "undefined") {
    // SSR: callers should only use this in client components.
    return "";
  }
  let id = window.localStorage.getItem(STORAGE_KEY);
  if (!id) {
    id = generateUUID();
    window.localStorage.setItem(STORAGE_KEY, id);
  }
  return id;
}

export function resetAnonId(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
