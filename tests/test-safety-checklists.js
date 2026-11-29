import { SAFETY_CHECKLISTS, checklistProgress, normalizeChecklistState, safetyChecklistKey } from "../js/utils/safety-checklists.js";

function assert(condition, message) { if (!condition) throw new Error(message); }

assert(SAFETY_CHECKLISTS.length >= 8, "Safety checklist coverage is incomplete");
for (const id of ["heavy-rain", "storm-lightning", "fire", "heatwave", "earthquake", "road-accident", "emergency-kit", "family-check"]) {
  assert(SAFETY_CHECKLISTS.some(checklist => checklist.id === id), `Missing required safety checklist: ${id}`);
}
assert(safetyChecklistKey("fire") === "city-emergency-alerts:safety-checklist:fire", "Safety checklist storage key failed");
assert(JSON.stringify(normalizeChecklistState([2, 0, 2, -1, 9, "1"], 3)) === JSON.stringify([0, 2]), "Checklist state normalization failed");
assert(checklistProgress([0, 1, 1, 6], 3) === "2/3", "Checklist progress failed");
