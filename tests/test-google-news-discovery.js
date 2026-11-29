import { FEED_URLS, normalizeGoogleNewsRss, corroborateGoogleDiscoveries, materializeGoogleDiscoveries, isPuneDistrictHeadline } from "../scripts/collectors/google-news-discovery-rss.js";
import { incidentFreshnessHours } from "../scripts/intelligence/life-safety-classification.js";

const checkedAt = "2026-07-11T12:00:00.000Z";
const xml = `<?xml version="1.0"?><rss><channel><item><title><![CDATA[Major fire in Pune industrial area - The Indian Express]]></title><link>https://news.google.com/rss/articles/example</link><pubDate>Sat, 11 Jul 2026 10:00:00 GMT</pubDate><source url="https://indianexpress.com">The Indian Express</source></item><item><title>पुण्यात मोठी आग - एबीपी माझा</title><link>https://news.google.com/mr</link><pubDate>Sat, 11 Jul 2026 10:10:00 GMT</pubDate><source>एबीपी माझा</source></item><item><title>Political meeting in Mumbai - TV9 Marathi</title><link>https://news.google.com/x</link><pubDate>Sat, 11 Jul 2026 10:00:00 GMT</pubDate><source>TV9 Marathi</source></item></channel></rss>`;
const discoveries = normalizeGoogleNewsRss(xml, checkedAt);
assert(discoveries.length === 2, "English and Marathi Pune emergency discoveries must be retained");
assert(discoveries[0].verificationStatus === "awaiting_direct_article", "Google discovery must not self-verify");
const verified = corroborateGoogleDiscoveries(discoveries, [{ id: "ie-direct", sourceId: "indian_express_pune", category: "fire", title: "Major fire in Pune industrial area", summary: "Fire breaks out in Pune industrial area", publishedAt: "2026-07-11T10:05:00.000Z" }]);
assert(verified[0].verificationStatus === "verified_direct_article", "Matching direct publisher article must verify a discovery");
const materialized = await materializeGoogleDiscoveries(discoveries, checkedAt);
assert(materialized.length === 2, "Trusted Google discoveries must create developing incidents");
assert(materialized.every(item => item.eventKind === "incident" && item.sourceTrust === "B" && item.collectionProvider === "Google News RSS"), "Google discoveries must remain trusted-media incidents, not official alerts");
const staleDiscovery = { ...discoveries[0], publishedAt: "2026-07-07T22:00:00.000Z" };
assert((await materializeGoogleDiscoveries([staleDiscovery], checkedAt)).length === 0, "Google-only discoveries older than 72 hours must not become current incidents");
const expiredPublicSafety = { ...discoveries[0], category: "public_safety", severity: "warning", publishedAt: "2026-07-09T22:00:00.000Z" };
assert((await materializeGoogleDiscoveries([expiredPublicSafety], checkedAt)).length === 0, "A discovery expired by its category lifecycle must not enter raw events as materialized");
const hindiXml = `<?xml version="1.0"?><rss><channel><item><title>\u092a\u0941\u0923\u0947 \u092e\u0947\u0902 \u0938\u0921\u093c\u0915 \u092c\u0902\u0926 - ANI</title><link>https://news.google.com/hi</link><pubDate>Sat, 11 Jul 2026 10:20:00 GMT</pubDate><source>ANI</source></item></channel></rss>`;
const hindi = normalizeGoogleNewsRss(hindiXml, checkedAt);
assert(hindi.length === 1 && hindi[0].publisherId === "ani" && hindi[0].category === "road_closure", "Hindi ANI discovery must be retained and classified");
const wariXml = `<?xml version="1.0"?><rss><channel><item><title>\u092a\u0941\u0923\u0947-\u0938\u094b\u0932\u093e\u092a\u0942\u0930 \u0930\u0938\u094d\u0924\u094d\u092f\u093e\u0935\u0930\u0940\u0932 \u0935\u093e\u0939\u0924\u0941\u0915\u0940\u0924 \u092c\u0926\u0932 - Lokmat</title><link>https://news.google.com/mr/wari</link><pubDate>Sat, 11 Jul 2026 10:20:00 GMT</pubDate><source>Lokmat</source></item></channel></rss>`;
const wari = normalizeGoogleNewsRss(wariXml, checkedAt);
assert(wari.length === 1 && wari[0].category === "road_closure", "Solapur road wording must not be misclassified as a flood");
const collapseXml = `<?xml version="1.0"?><rss><channel><item><title>Pune building collapse leaves workers trapped - NDTV</title><link>https://news.google.com/collapse</link><pubDate>Sat, 11 Jul 2026 10:30:00 GMT</pubDate><source>NDTV</source></item></channel></rss>`;
const collapse = normalizeGoogleNewsRss(collapseXml, checkedAt);
assert(collapse.length === 1 && collapse[0].publisherId === "ndtv" && collapse[0].category === "structural_collapse", "Trusted Pune structural-collapse reporting must be retained");
const accidentXml = `<?xml version="1.0"?><rss><channel>
<item><title>Elderly man killed in Akurdi hit-and-run accident - The Times of India</title><link>https://news.google.com/akurdi</link><pubDate>Sat, 11 Jul 2026 10:35:00 GMT</pubDate><source>The Times of India</source></item>
<item><title>Three women killed as truck crashes into procession of warkaris in Pune - ThePrint</title><link>https://news.google.com/theprint</link><pubDate>Sat, 11 Jul 2026 10:36:00 GMT</pubDate><source>ThePrint</source></item>
<item><title>3 women killed, 4 critical after truck ploughs into Ashadhi Ekadashi pilgrims near Pune - Moneycontrol.com</title><link>https://news.google.com/moneycontrol</link><pubDate>Sat, 11 Jul 2026 10:37:00 GMT</pubDate><source>Moneycontrol.com</source></item>
<item><title>Maharashtra wari accident: Three warkaris killed after truck hits pilgrimage procession in Pune - Mid-day</title><link>https://news.google.com/midday</link><pubDate>Sat, 11 Jul 2026 10:38:00 GMT</pubDate><source>Mid-day</source></item>
</channel></rss>`;
const accidents = normalizeGoogleNewsRss(accidentXml, checkedAt);
assert(accidents.length === 4 && accidents.every(item => item.category === "accident"), "Hit-and-run and procession collision wording must create accident incidents");
assert(accidents.every(item => incidentFreshnessHours(item) === 72), "Fatal accident discoveries must remain eligible for the full 72-hour discovery window");
assert(["the_print", "moneycontrol", "mid_day"].every(id => accidents.some(item => item.publisherId === id)), "ThePrint, Moneycontrol and Mid-day must be accepted as Tier 2 publishers");
const englishQuery = FEED_URLS.map(decodeURIComponent).find(url => url.includes("Pune (accident OR hit-and-run")) || "";
assert(englishQuery.includes("Pune (accident OR hit-and-run") && !englishQuery.includes("Pune (PMC OR"), "Pune accident discovery must not require an extra municipal keyword");
assert(FEED_URLS.some(url => decodeURIComponent(url).includes("PCMC OR Pimpri")) && FEED_URLS.some(url => decodeURIComponent(url).includes("Pune District OR Lonavala")), "PCMC localities and Pune District towns must have focused discovery searches");
assert(["hindustantimes.com/cities/pune-news", "punekarnews.in", "indianexpress.com/article/cities/pune", "timesofindia.indiatimes.com/city/pune"].every(domain => FEED_URLS.some(url => decodeURIComponent(url).includes(`site:${domain}`))), "High-value Pune publishers must have focused feeds so broad news volume cannot crowd out safety reports");
const localityOnlyXml = `<?xml version="1.0"?><rss><channel>
<item><title>Fatal Bopdev Ghat accident puts roadside bus stop safety under scanner - Hindustan Times</title><link>https://news.google.com/bopdev</link><pubDate>Sat, 11 Jul 2026 10:39:00 GMT</pubDate><source>Hindustan Times</source></item>
<item><title>Massive fire damages 45 shops and six houses in Ganj Peth - Punekar News</title><link>https://news.google.com/ganj-peth</link><pubDate>Sat, 11 Jul 2026 10:39:30 GMT</pubDate><source>Punekar News</source></item>
</channel></rss>`;
const localityOnly = normalizeGoogleNewsRss(localityOnlyXml, checkedAt);
assert(localityOnly.length === 2 && localityOnly.some(item => item.category === "accident") && localityOnly.some(item => item.category === "fire"), "Trusted locality-only Pune headlines must not be rejected for omitting the word Pune");
assert(isPuneDistrictHeadline("Road closed after incident at Uruli Kanchan") && !isPuneDistrictHeadline("Road closed after incident in Mumbai"), "Pune District locality scope must expand recall without accepting unrelated cities");
const advisoryXml = `<?xml version="1.0"?><rss><channel>
<item><title>Pune rain: Khadakwasla dam discharge continues, citizens advised to stay alert - The Indian Express</title><link>https://news.google.com/dam</link><pubDate>Sat, 11 Jul 2026 10:40:00 GMT</pubDate><source>The Indian Express</source></item>
<item><title>PMC advises Pune residents to boil tap water amid turbidity concerns - Hindustan Times</title><link>https://news.google.com/water</link><pubDate>Sat, 11 Jul 2026 10:41:00 GMT</pubDate><source>Hindustan Times</source></item>
</channel></rss>`;
const advisories = normalizeGoogleNewsRss(advisoryXml, checkedAt);
assert(advisories.some(item => item.category === "dam_release"), "Dam discharge reporting must be discovered");
assert(advisories.some(item => item.category === "health_emergency"), "Drinking-water safety advisories must be discovered");
const broaderSafetyXml = `<?xml version="1.0"?><rss><channel>
<item><title>Pune FDA seizes adulterated food after safety raid - Times of India</title><link>https://news.google.com/food</link><pubDate>Sat, 11 Jul 2026 10:43:00 GMT</pubDate><source>Times of India</source></item>
<item><title>Hazardous air quality alert issued for Pune after toxic smoke - NDTV</title><link>https://news.google.com/air</link><pubDate>Sat, 11 Jul 2026 10:44:00 GMT</pubDate><source>NDTV</source></item>
</channel></rss>`;
const broaderSafety = normalizeGoogleNewsRss(broaderSafetyXml, checkedAt);
assert(broaderSafety.some(item => item.category === "food_safety"), "Material food-safety incidents must be discovered");
assert(broaderSafety.some(item => item.category === "environmental_hazard"), "Material environmental-health hazards must be discovered");
const attributedXml = `<?xml version="1.0"?><rss><channel><item><title>IMD issues red alert for Pune ghats amid very heavy rain - Hindustan Times</title><link>https://news.google.com/imd</link><pubDate>Sat, 11 Jul 2026 10:42:00 GMT</pubDate><source>Hindustan Times</source></item></channel></rss>`;
const attributedWarning = normalizeGoogleNewsRss(attributedXml, checkedAt);
assert(attributedWarning[0]?.reportedAuthority === "India Meteorological Department", "Named official authority must be retained from a trusted-media alert headline");
console.log("Google News discovery tests passed.");
function assert(condition, message) { if (!condition) throw new Error(message); }
