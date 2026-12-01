import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile("index.html", "utf8");
const app = await readFile("app.js", "utf8");

// Catch parse-time failures before any browser code can execute.
new Function(app);

// Every navigation tab must have exactly one matching panel.
const tabs = [...html.matchAll(/class="nav-tab[^"]*"[^>]*data-tab="([^"]+)"/g)].map(m => m[1]);
const panels = [...html.matchAll(/class="[^"]*tab-panel[^"]*"[^>]*data-panel="([^"]+)"/g)].map(m => m[1]);
assert.ok(tabs.length > 0, "No navigation tabs found");
assert.equal(new Set(tabs).size, tabs.length, "Duplicate navigation tab key");
assert.ok(panels.length >= tabs.length, "A navigation tab is missing its content panel");
assert.ok(tabs.every(tab => panels.includes(tab)), "A navigation tab has no matching content panel");
assert.ok(panels.every(panel => tabs.includes(panel)), "A content panel has no matching navigation tab");

// Keep the independent navigation fallback in index.html.
assert.match(html, /document\.addEventListener\(["']click["'],\s*function/);
assert.match(html, /\.nav-tab/);
assert.match(html, /hashchange/);
assert.match(html, /history\.replaceState/);

// Guard the critical Sleeper startup path from accidental removal.
assert.match(app, /sleeperCoreReady/);
assert.match(app, /buildTeams\s*\(/);
assert.match(app, /\/league\//);
assert.match(app, /\/users/);
assert.match(app, /\/rosters/);

// The default week follows Sleeper's active week (Tuesday 12:00 a.m. ET
// rollover), with latest-completed-week + 1 used only before NFL state loads.
assert.match(app, /Tuesday 12:00 a\.m\. Eastern rollover/);
const weekFunction = app.match(/function getDefaultLeagueWeek\(latestCompletedWeek = getLatestCompletedWeek\(\)\) \{([\s\S]*?)\n\}/);
assert.ok(weekFunction, "Default league week helper is missing");
const makeDefaultWeek = new Function("state", "getWeeksToLoad", "num",
  `return function (latestCompletedWeek) { ${weekFunction[1]} }`);
const getDefaultWeek = makeDefaultWeek({ nflState: { week: 13 } }, () => 17, Number);
assert.equal(getDefaultWeek(12), 13, "Sleeper active week should be the default");
const fallbackWeek = makeDefaultWeek({ nflState: null }, () => 17, Number);
assert.equal(fallbackWeek(12), 13, "Fallback should advance beyond the latest completed week");
const activeWeek = makeDefaultWeek({ nflState: { week: 12 } }, () => 17, Number);
assert.equal(activeWeek(11), 12, "An in-progress week should remain selected");

console.log(`Core regression checks passed: app.js parses; ${tabs.length} navigation tabs match ${panels.length} panels; Sleeper startup and current-week logic are present.`);
