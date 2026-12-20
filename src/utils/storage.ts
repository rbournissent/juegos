/**
 * Safe localStorage helpers that handle private browsing, quota errors,
 * and malformed JSON without crashing the app.
 */
export function readStorage<T = unknown>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

const visitedInSession = new Set<string>();

/**
 * Returns true at most once per browser page load (survives in-app route
 * switches and avoids React StrictMode double-toasts).
 */
export function shouldNotifyRestore(key: string, hasSavedMatch: boolean): boolean {
  if (visitedInSession.has(key)) return false;
  visitedInSession.add(key);
  return hasSavedMatch;
}
