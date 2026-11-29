import fs from "fs/promises";

function assert(condition, message) { if (!condition) throw new Error(message); }
const journeyUi = await fs.readFile(new URL("../js/ui/journey.js", import.meta.url), "utf8");
const cardsCss = await fs.readFile(new URL("../css/cards.css", import.meta.url), "utf8");
const responsiveCss = await fs.readFile(new URL("../css/responsive.css", import.meta.url), "utf8");

assert(journeyUi.indexOf('id="journeyResults"') < journeyUi.indexOf('id="journeyRoadClosures"'), "Road closures must render after journey results");
assert(journeyUi.includes("Road-closure information is unavailable") && journeyUi.includes("zero qualifying current road closures"), "Journey must distinguish unavailable closure data from a verified zero result");
assert(journeyUi.includes("Google Maps recalculates the route"), "TomTom-to-Google route recalculation limitation must be disclosed");
assert(journeyUi.includes("invalidateAnalysis"), "Changing journey inputs must invalidate prior analysis");
assert(journeyUi.includes('class="grid journey-metrics"'), "Journey metrics need a dedicated layout class");
assert(cardsCss.includes(".journey-metrics .metric strong,.journey-metrics .metric span{display:block}"), "Journey metric labels must be on a separate line");
assert(responsiveCss.includes(".tabs{overflow-x:hidden}") && responsiveCss.includes(".tabs button{min-width:0;flex:1 1 0"), "All mobile tabs must fit without horizontal scrolling");
