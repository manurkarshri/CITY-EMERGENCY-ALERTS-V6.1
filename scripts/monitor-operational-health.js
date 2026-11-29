import { readJson, writeJson } from "./lib/io.js";

const now = new Date();
const health = await readJson("data/source-health.json", { sources: [] });
const alerts = await readJson("data/alerts.json", { items: [] });
const incidents = await readJson("data/incidents.json", { items: [] });
const discoveries = await readJson("data/google-news-discovery.json", { items: [] });
const previous = await readJson("data/operational-observations.json", { observations: [] });
const cutoff = now.getTime() - 7 * 24 * 36e5;

const observation = {
  observedAt: now.toISOString(),
  sources: (health.sources || []).map(source => ({
    id: source.id,
    status: source.status,
    sourceCheckedAt: source.sourceCheckedAt || null,
    lastSuccessfulAt: source.lastSuccessfulAt || null,
    ageMinutes: ageMinutes(source.lastSuccessfulAt, now),
    error: source.error || null
  })),
  counts: {
    alerts: (alerts.items || []).length,
    incidents: (incidents.items || []).length,
    googleDiscoveries: (discoveries.items || []).length,
    googleMaterialized: (discoveries.items || []).filter(item => item.finalDecision === "materialized").length,
    googleRejected: (discoveries.items || []).filter(item => item.finalDecision === "rejected").length
  }
};

const observations = [...(previous.observations || []).filter(item => new Date(item.observedAt).getTime() >= cutoff), observation];
await writeJson("data/operational-observations.json", {
  schemaVersion: "6.1.0",
  windowStartedAt: observations[0]?.observedAt || observation.observedAt,
  generatedAt: observation.observedAt,
  requiredWindowHours: 168,
  observedWindowHours: observations.length > 1 ? Math.round((new Date(observation.observedAt) - new Date(observations[0].observedAt)) / 36e5 * 10) / 10 : 0,
  observations
});

function ageMinutes(value, reference) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? Math.max(0, Math.round((reference.getTime() - time) / 60000)) : null;
}
