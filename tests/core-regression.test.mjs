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



// Hall of Fame playoff appearance rate uses only completed seasons and sorts by percentage.
const playoffRateMatch = app.match(/function hallPlayoffAppearanceRate\\(stat,currentSeason\\)\\{([\\s\\S]*?)\\n\\}/);
assert.ok(playoffRateMatch, "Hall of Fame playoff appearance rate helper is missing");
const makePlayoffRate = new Function("state", `return function (stat,currentSeason) { ${playoffRateMatch[1]} }`);
const playoffRate = makePlayoffRate({ league: { season: 2026 } });
const evanSeasons = new Set([2017,2018,2019,2020,2021,2022,2023,2024,2025,2026]);
const evanPlayoffs = new Set([2017,2018,2019,2020,2021,2022,2023]);
assert.equal(playoffRate({ seasons: evanSeasons, playoffAppearances: evanPlayoffs }), 7/9, "Current season must not enter the playoff appearance denominator");
assert.match(app, /value="playoffPct">Playoff Appearance %/);
assert.match(app, /if\\(key==="playoffPct"\\)/);
assert.match(app, /PLAYOFF APP %/);

// Week 12 parlay picks must occupy their own week and map to the correct managers.
const parlayWeeksMatch = app.match(/const PARLAY_WEEKS=(\[[\s\S]*?\])\s*\nconst PARLAY_PLACERS=/);
assert.ok(parlayWeeksMatch, "Parlay week data declaration is missing");
const parlayWeeks = new Function("return " + parlayWeeksMatch[1])();
assert.equal(parlayWeeks.length, 12, "Week 12 picks must be a separate week");
const parlayManagers = ["Evan","Tanz","Ben","Brandon","Colby","Joey","Marc","Butta","Lee","Ders","Pat","Kevin"];
const week11Text = JSON.stringify(parlayWeeks[10]);
assert.ok(!week11Text.includes("Chris Rodriguez"), "Week 12 picks must not be nested in Week 11");
const week12 = parlayWeeks[11];
assert.equal(week12.length, 12, "Week 12 must have one slot per manager");
const week12ByManager = Object.fromEntries(parlayManagers.map((manager, i) => [manager, week12[i]]));
assert.equal(week12ByManager.Evan, "Chris Rodriguez Jr. anytime TD");
assert.equal(week12ByManager.Tanz, "Stefon Diggs anytime TD");
assert.equal(week12ByManager.Ben, "Josh Cameron O40.5 receiving yards");
assert.deepEqual(week12ByManager.Brandon, ["Travis Etienne U42.5 rushing yards","Ashton Jeanty O80.5 rushing + receiving yards"]);
assert.equal(week12ByManager.Colby, "Ja'Marr Chase anytime TD");
assert.equal(week12ByManager.Joey, "Commanders -6.5");
assert.equal(week12ByManager.Marc, "Tommy DeVito U174.5 passing yards");
assert.equal(week12ByManager.Butta, "Quinshon Judkins anytime TD");
assert.equal(week12ByManager.Lee, "Antonio Williams U47.5 receiving yards");
assert.equal(week12ByManager.Ders, "Drake London O70.5 receiving yards");
assert.equal(week12ByManager.Pat, "Chase Brown U45.5 rushing yards");
assert.equal(week12ByManager.Kevin, "Giants -4.5");
const placerMatch = app.match(/const PARLAY_PLACERS=(\[[\s\S]*?\]);/);
assert.ok(placerMatch, "Parlay placer data is missing");
const parlayPlacers = new Function("return " + placerMatch[1])();
assert.equal(parlayPlacers[11], "Ders", "Ders placed the Week 12 parlay");
for (const [name,id] of [["chris rodriguez","10219"],["tommy devito","11292"],["quinshon judkins","12512"],["drake london","8112"]]) {
  assert.match(app, new RegExp('"' + name + '": "' + id + '"'), name + " should use the verified Sleeper player ID");
}
assert.match(app, /"chris rodriguez": \{position:"RB",team:"JAX"\}/);
assert.match(app, /"tommy devito": \{position:"QB",team:"NE"\}/);
assert.match(app, /"quinshon judkins": \{position:"RB",team:"CLE"\}/);
assert.match(app, /"drake london": \{position:"WR",team:"ATL"\}/);

console.log(`Core regression checks passed: app.js parses; ${tabs.length} navigation tabs match ${panels.length} panels; Sleeper startup and current-week logic are present.`);
