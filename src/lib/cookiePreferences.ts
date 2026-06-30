import type { CookiePreferences } from "../types";

const STORAGE_KEY = "isfmph-cookie-preferences";

export function getCookiePreferences(): CookiePreferences | null {
  if (typeof window === "undefined") return null;

  const stored = localStorage.getItem(STORAGE_KEY);

  try {
    return stored ? (JSON.parse(stored) as CookiePreferences) : null;
  } catch {
    return null;
  }
}

export function saveCookiePreferences(prefs: CookiePreferences) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}
