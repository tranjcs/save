let counter = 0;

/** Short unique id. Uses crypto when available; falls back to time + counter. */
export function uid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : `${Date.now().toString(36)}${(counter++).toString(36)}`;
  return `${prefix}_${rand}`;
}
