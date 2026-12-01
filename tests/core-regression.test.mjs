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
assert.equal(new Set(panels).size, panels.length, "Duplicate tab panel key");
assert.deepEqual([...tabs].sort(), [...panels].sort(), "Navigation tabs and panels do not match");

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

console.log(`Core regression checks passed: app.js parses; ${tabs.length} navigation tabs match ${panels.length} panels; Sleeper startup hooks are present.`);
