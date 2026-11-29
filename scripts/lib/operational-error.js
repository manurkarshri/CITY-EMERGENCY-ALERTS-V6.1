export function compactOperationalError(error, fallback) {
  const value = String(error?.message || error || "");
  if (/timed?\s*out|curl:\s*\(28\)|ETIMEDOUT|AbortError/i.test(value)) return fallback.replace("failed", "timed out");
  const http = value.match(/(?:HTTP|status)\s*(\d{3})/i);
  if (http) return `${fallback.replace(/\.$/, "")} (HTTP ${http[1]}).`;
  const firstLine = value.split(/\r?\n/).find(line => line.trim())?.trim();
  return firstLine ? `${firstLine.slice(0, 180)}${firstLine.length > 180 ? "…" : ""}` : fallback;
}
