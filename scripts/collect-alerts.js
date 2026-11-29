import { fetchImdNowcasts } from "./collectors/imd-nowcast-rss.js";
import { fetchIndianExpressIncidents } from "./collectors/indian-express-pune-rss.js";
import { fetchHindustanTimesIncidents } from "./collectors/hindustan-times-pune-rss.js";
import { fetchNdmaSachetAlerts } from "./collectors/ndma-sachet-cap.js";
import { fetchPuneMetroIncidents } from "./collectors/pune-metro-press-releases.js";
import { fetchGoogleNewsDiscoveries, corroborateGoogleDiscoveries, materializeGoogleDiscoveries } from "./collectors/google-news-discovery-rss.js";
import { fetchFreeNewsIncidents } from "./collectors/free-news-api.js";
import { fetchNewsDataIncidents } from "./collectors/newsdata-io.js";
import { readJson, writeJson } from "./lib/io.js";
import { log } from "./lib/logger.js";
import { summarizeCollection } from "./collectors/collection-health.js";
import { classifyQualifyingMediaArticle } from "./intelligence/media-article-qualification.js";
import { incidentFreshnessHours } from "./intelligence/life-safety-classification.js";

const previous = await readJson("data/raw-events.json", { items: [] });
const checkedAt = new Date().toISOString();
const collectors = [
  ["imd_nowcast", "IMD Pune Nowcast", fetchImdNowcasts],
  ["ndma_sachet", "NDMA SACHET Maharashtra CAP", fetchNdmaSachetAlerts],
  ["indian_express_pune", "Indian Express Pune", fetchIndianExpressIncidents],
  ["hindustan_times_pune", "Hindustan Times Pune", fetchHindustanTimesIncidents],
  ["pune_metro", "Pune Metro Official Updates", fetchPuneMetroIncidents]
];
if (process.env.FREE_NEWS_API_KEY) collectors.push(["free_news_api", "FreeNewsAPI trusted-media discovery", fetchFreeNewsIncidents]);
if (process.env.NEWSDATA_API_KEY) collectors.push(["newsdata_io", "NewsData.io trusted-media backup", fetchNewsDataIncidents]);
const results = await Promise.allSettled(collectors.map(([id, , collect]) => {
  const prior = (previous.sources || []).find(source => source.id === id);
  return collect({ checkedAt, etag: prior?.etag, lastSuccessfulAt: prior?.lastSuccessfulAt });
}));
const items = [];
const errors = [];
const sourceStates = [];
results.forEach((result, index) => {
  const [sourceId, name] = collectors[index];
  if (result.status === "fulfilled") {
    const prior = (previous.sources || []).find(source => source.id === sourceId);
    const priorItems = preservedItems(previous.items, sourceId);
    items.push(...(result.value.notModified ? priorItems : result.value));
    sourceStates.push({ id: sourceId, name, status: "healthy", sourceCheckedAt: checkedAt, lastSuccessfulAt: result.value.skipped ? prior?.lastSuccessfulAt || checkedAt : checkedAt, error: null, etag: result.value.etag || null, itemsCollected: (result.value.notModified ? priorItems : result.value).length || 0 });
  }
  else {
    errors.push(`${sourceId}: ${result.reason?.message || "collection failed"}`);
    const preserved = preservedItems(previous.items, sourceId);
    items.push(...preserved);
    const prior = (previous.sources || []).find(source => source.id === sourceId);
    sourceStates.push({ id: sourceId, name, status: preserved.length ? "stale" : "unavailable", sourceCheckedAt: checkedAt, lastSuccessfulAt: prior?.lastSuccessfulAt || null, error: result.reason?.message || "Collection failed" });
  }
});
function preservedItems(items, sourceId) {
  return (items || []).filter(item => {
    if ((item.collectionSourceId || item.sourceId) !== sourceId || !item.expiresAt || new Date(item.expiresAt) <= new Date()) return false;
    if (!["free_news_api", "newsdata_io"].includes(sourceId)) return true;
    // Re-apply the current qualification rule to cached provider results. This means
    // a rule improvement takes effect immediately, even when NewsData is waiting
    // for its deliberately limited refresh interval.
    return isStrictPuneHeadline(item.title)
      && Boolean(classifyQualifyingMediaArticle(item.title, item.summary));
  });
}
function isStrictPuneHeadline(title) {
  return /\bpune\b|\bpimpri\b|\bchinchwad\b|\bpcmc\b|\u092a\u0941\u0923(?:\u0947|\u094d\u092f)|\u092a\u093f\u0902\u092a\u0930\u0940|\u091a\u093f\u0902\u091a\u0935\u0921|\u092a\u0940\u0938\u0940\u090f\u092e\u0938\u0940/i.test(String(title || ""));
}
const successful = results.filter(result => result.status === "fulfilled").length;
const collectionHealth = summarizeCollection(sourceStates, errors);
let discoveryData = { schemaVersion: "6.1.0", provider: "Google News RSS", sourceCheckedAt: checkedAt, status: "unavailable", error: null, items: [] };
try {
  const discoveries = await fetchGoogleNewsDiscoveries({ checkedAt });
  const verifiedDiscoveries = corroborateGoogleDiscoveries(discoveries, items);
  const developingIncidents = await materializeGoogleDiscoveries(verifiedDiscoveries, checkedAt);
  items.push(...developingIncidents);
  const materializedIds = new Set(developingIncidents.map(item => item.upstreamId));
  const auditedDiscoveries = verifiedDiscoveries.map(discovery => ({
    ...discovery,
    finalDecision: materializedIds.has(discovery.id) ? "materialized" : "rejected",
    rejectionReason: materializedIds.has(discovery.id) ? null : discoveryRejectionReason(discovery, checkedAt)
  }));
  discoveryData = { ...discoveryData, generatedAt: checkedAt, status: "healthy", items: auditedDiscoveries, collectedItems: discoveries.length, qualifiedItems: verifiedDiscoveries.length, materializedItems: developingIncidents.length };
  sourceStates.push({ id: "google_news_discovery", name: "Google News trusted-media discovery", status: "healthy", sourceCheckedAt: checkedAt, lastSuccessfulAt: checkedAt, error: null, itemsCollected: discoveries.length, itemsQualified: verifiedDiscoveries.length, itemsMaterialized: developingIncidents.length });
} catch (error) {
  const preserved = preservedItems(previous.items, "google_news_discovery");
  items.push(...preserved);
  discoveryData.error = error?.message || "Google News discovery failed";
  sourceStates.push({ id: "google_news_discovery", name: "Google News trusted-media discovery", status: preserved.length ? "stale" : "unavailable", sourceCheckedAt: checkedAt, lastSuccessfulAt: (previous.sources || []).find(source => source.id === "google_news_discovery")?.lastSuccessfulAt || null, error: discoveryData.error, itemsCollected: 0, itemsQualified: preserved.length });
}
await writeJson("data/google-news-discovery.json", discoveryData);
await writeJson("data/raw-events.json", { schemaVersion: "6.1.0", mode: "live", status: collectionHealth.status,
  sourceCheckedAt: checkedAt, lastSuccessfulAt: successful ? checkedAt : previous.lastSuccessfulAt || null, error: collectionHealth.error, optionalErrors: collectionHealth.optionalErrors, sources: sourceStates, items });
log("Live alert and incident collection completed.", { activeItems: items.length, successfulSources: successful, errors: errors.length });

function discoveryRejectionReason(discovery, now) {
  const published = new Date(discovery.publishedAt);
  if (!Number.isFinite(published.getTime())) return "invalid_published_timestamp";
  if (new Date(now) - published > 72 * 36e5) return "older_than_discovery_window_72h";
  const hours = incidentFreshnessHours(discovery);
  if (new Date(published.getTime() + hours * 36e5) <= new Date(now)) return `expired_by_category_policy_${hours}h`;
  return "not_materialized_unknown";
}
