import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile("index.html", "utf8");
const css = await readFile("styles.css", "utf8");
const headers = await readFile("_headers", "utf8");
const app = await readFile("app.js", "utf8");
const sleeperPlayersApi = await readFile("functions/api/sleeper-players.js", "utf8");
const revealScript = await readFile("js/power-rankings-reveal.js", "utf8");
const rankingsReport = await readFile("js/weekly-rankings-report.js", "utf8");

// Catch parse-time failures before any browser code can execute.
new Function(app);

// The weekly report must always carry the non-optional team-first narrative brief
// into the copied prompt, so editorial feedback cannot disappear between weeks.
assert.match(rankingsReport, /MANDATORY EDITORIAL STANDARD — TEAM-FIRST, NARRATIVE-BASED BLURBS/);
assert.match(rankingsReport, /Is the team the main character/);
assert.match(rankingsReport, /Player names, individual stats, injuries, and news are supporting evidence only/);
assert.match(rankingsReport, /Do NOT make a player the subject or opening hook/);
assert.match(rankingsReport, /Could the blurb stand without naming a player/);
assert.match(rankingsReport, /MANDATORY EVALUATION RULE — POINTS AGAINST IS NEVER A NEGATIVE/);
assert.match(rankingsReport, /Never use points against \(PA\) as a negative/);
assert.match(rankingsReport, /cannot play defense/);
assert.match(rankingsReport, /If PA is discussed, frame it neutrally as strength of schedule context/);
assert.match(rankingsReport, /never as a standalone ranking boost or penalty/);
assert.match(rankingsReport, /lines\.push\(EDITORIAL_DIRECTIVE\)/);


// Static-asset performance safeguards: versioned assets may be cached for a
// year, while the HTML entry point must revalidate to pick up new versions.
assert.ok(html.includes("styles.css?v=20261221-performance"));
assert.ok(html.includes("app.js?v=20261221-performance"));
assert.ok(html.includes("family=DM+Mono:wght@400;500&family=DM+Sans:"));
assert.ok(html.includes("display=swap"));
assert.ok(!html.includes("family=Inter"), "Unused Inter font download should stay removed");
assert.doesNotMatch(css, /font-family:Inter/i);
assert.ok(headers.includes("/\n  Cache-Control: public, max-age=0, must-revalidate"));
assert.ok(headers.includes("/app.js\n  Cache-Control: public, max-age=31536000, immutable"));
assert.ok(headers.includes("/styles.css\n  Cache-Control: public, max-age=31536000, immutable"));
assert.ok(headers.includes("/js/*\n  Cache-Control: public, max-age=86400"));
assert.ok(headers.includes("/assets/*\n  Cache-Control: public, max-age=86400"));
assert.equal((html.match(/<main\b/g) || []).length, 1, "HTML must contain one main landmark");
assert.ok(app.includes('loading="lazy" decoding="async"'), "Manager avatars should load lazily and decode asynchronously");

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

// The default week is the latest fully completed week, bounded by Sleeper's active week.
assert.match(app, /12:00 a\.m\. Eastern Tuesday/);
assert.equal((app.match(/Math\.min\(18, num\((?:value\?\.week|state\.nflState\?\.week)/g)||[]).length, 2,
  "Active NFL week must not be capped at the final regular-season week");
assert.match(app, /activeWeek>=playoffStart/, "The phase tracker must switch to playoffs at the configured playoff start week");
const weekFunction = app.match(/function getDefaultLeagueWeek\(latestCompletedWeek = getLatestCompletedWeek\(\)\) \{([\s\S]*?)\n\}/);
assert.ok(weekFunction, "Default league week helper is missing");
const makeDefaultWeek = new Function("state", "getWeeksToLoad", "num",
  `return function (latestCompletedWeek) { ${weekFunction[1]} }`);
const getDefaultWeek = makeDefaultWeek({ nflState: { week: 14 } }, () => 17, Number);
assert.equal(getDefaultWeek(13), 13, "The latest completed week should be the default");
const fallbackWeek = makeDefaultWeek({ nflState: null }, () => 17, Number);
assert.equal(fallbackWeek(12), 12, "Fallback should use the latest completed week");
const activeWeek = makeDefaultWeek({ nflState: { week: 13 } }, () => 17, Number);
assert.equal(activeWeek(12), 12, "An in-progress week should not replace the latest completed week");



// Hall of Fame playoff appearance rate uses only completed seasons and sorts by percentage.
const playoffRateMatch = app.match(/function hallPlayoffAppearanceRate\(stat,currentSeason\)\{([\s\S]*?)\n\}/);
assert.ok(playoffRateMatch, "Hall of Fame playoff appearance rate helper is missing");
const makePlayoffRate = new Function("state", "return function (stat,currentSeason) { " + playoffRateMatch[1] + " }");
const playoffRate = makePlayoffRate({ league: { season: 2026 } });
const evanSeasons = new Set([2017,2018,2019,2020,2021,2022,2023,2024,2025,2026]);
const evanPlayoffs = new Set([2017,2018,2019,2020,2021,2022,2023]);
assert.equal(playoffRate({ seasons: evanSeasons, playoffAppearances: evanPlayoffs }), 7/9, "Current season must not enter the playoff appearance denominator");
assert.match(app, /value="playoffPct">Playoff Appearance %/);
assert.match(app, /if\(key==="playoffPct"\)/);
assert.match(app, /PLAYOFF APP %/);

// Week 12 through Week 14 parlay picks must occupy their own weeks and map to the correct managers.
const parlayWeeksMatch = app.match(/const PARLAY_WEEKS=(\[[\s\S]*?\])\s*\nconst PARLAY_PLACERS=/);
assert.ok(parlayWeeksMatch, "Parlay week data declaration is missing");
const parlayWeeks = new Function("return " + parlayWeeksMatch[1])();
assert.equal(parlayWeeks.length, 14, "Week 14 picks must be a separate week");
assert.match(app, /for\(let start=1;start<=14;start\+=3\)\{[\s\S]*?Math\.min\(3,15-start\)/, "Parlay history loader must request Week 14 data");
const parlayManagers = ["Evan","Tanz","Ben","Brandon","Colby","Joey","Marc","Butta","Lee","Ders","Pat","Kevin"];
const week11Text = JSON.stringify(parlayWeeks[10]);
assert.ok(!week11Text.includes("Chris Rodriguez"), "Week 12 picks must not be nested in Week 11");
const week12 = parlayWeeks[11];
assert.equal(week12.length, 12, "Week 12 must have one slot per manager");
const week12ByManager = Object.fromEntries(parlayManagers.map((manager, i) => [manager, week12[i]]));
assert.equal(week12ByManager.Evan, "Chris Rodriguez Jr. anytime TD");
assert.equal(week12ByManager.Tanz, "Stefon Diggs anytime TD");
assert.equal(week12ByManager.Ben, "Josh Cameron O40.5 receiving yards");
assert.deepEqual(week12ByManager.Brandon, ["Ashton Jeanty O80.5 rushing + receiving yards"]);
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
assert.equal(parlayPlacers[12], "Joey", "Joey placed the Week 13 parlay");
assert.equal(parlayPlacers[13], "Butta", "Butta placed the Week 14 parlay");
const week13 = parlayWeeks[12];
assert.equal(week13.length, 12, "Week 13 must have one slot per manager");
const week13ByManager = Object.fromEntries(parlayManagers.map((manager, i) => [manager, week13[i]]));
assert.equal(week13ByManager.Evan, "Chris Rodriguez Jr. anytime TD");
assert.equal(week13ByManager.Tanz, "N/A");
assert.equal(week13ByManager.Ben, "Jameson Williams O25.5 longest reception");
assert.equal(week13ByManager.Brandon, "James Cook anytime TD");
assert.equal(week13ByManager.Colby, "Chuba Hubbard anytime TD");
assert.equal(week13ByManager.Joey, "Lions -6.5");
assert.equal(week13ByManager.Marc, "Cam Ward 180+ passing yards");
assert.equal(week13ByManager.Butta, "Sam LaPorta anytime TD");
assert.equal(week13ByManager.Lee, "DeVonta Smith O71.5 receiving yards");
assert.equal(week13ByManager.Ders, "N/A");
assert.equal(week13ByManager.Pat, "Chase Brown U38.5 rushing yards");
assert.equal(week13ByManager.Kevin, "Jacory Croskey-Merritt anytime TD");
const week14 = parlayWeeks[13];
assert.equal(week14.length, 12, "Week 14 must have one slot per manager");
const week14ByManager = Object.fromEntries(parlayManagers.map((manager, i) => [manager, week14[i]]));
assert.equal(week14ByManager.Evan, "Amon-Ra St. Brown anytime TD");
assert.equal(week14ByManager.Tanz, "N/A");
assert.equal(week14ByManager.Ben, "Jameson Williams 60+ receiving yards");
assert.equal(week14ByManager.Brandon, "Anthony Richardson anytime TD");
assert.equal(week14ByManager.Colby, "Jameis Winston anytime TD");
assert.equal(week14ByManager.Joey, "Kyle Monangai anytime TD");
assert.equal(week14ByManager.Marc, "Bryce Young O249.5 passing yards");
assert.equal(week14ByManager.Butta, "Woody Marks anytime TD");
assert.equal(week14ByManager.Lee, "Jayden Daniels U27.5 rushing yards");
assert.equal(week14ByManager.Ders, "Josh Allen O0.5 interceptions");
assert.equal(week14ByManager.Pat, "Chase Brown U29.5 rushing yards");
assert.equal(week14ByManager.Kevin, "George Kittle O49.5 receiving yards");
assert.ok(app.includes("manager===\"Ben\"&&w.placer===\"Ben (random spin)\""), "Parlay page must count Ben's random-spin placement");
for (const [name,id] of [["chris rodriguez","10219"],["tommy devito","11292"],["quinshon judkins","12512"],["drake london","8112"],["jacory croskey merritt","12533"]]) {
  assert.match(app, new RegExp('"' + name + '": "' + id + '"'), name + " should use the verified Sleeper player ID");
}
assert.match(app, /"chris rodriguez": \{position:"RB",team:"JAX"\}/);
assert.match(app, /"tommy devito": \{position:"QB",team:"NE"\}/);
assert.match(app, /"quinshon judkins": \{position:"RB",team:"CLE"\}/);
assert.match(app, /"drake london": \{position:"WR",team:"ATL"\}/);
assert.match(app, /"jacory croskey merritt": \{position:"RB",team:"WAS",full_name:"Jacory Croskey-Merritt"\}/);
assert.match(app, /"kenneth walker": "8151"/);

 
// Sleeper's player-directory map key is canonical even if a nested player_id
// field is stale or points at a duplicate. Reproduce the ID mismatch that kept
// Over/under grading is shared across every prop family. U is strictly below
// the line, O is strictly above it, and an exact line is a push.
const overUnderMatch = app.match(/function gradeParlayOverUnder\(value,threshold,direction\)\{([\s\S]*?)\n\}/);
assert.ok(overUnderMatch, "Shared over/under grading helper is missing");
const gradeOverUnder = new Function("value","threshold","direction",overUnderMatch[1]);
assert.equal(gradeOverUnder(26,38.5,"U"),"HIT","Pat's 26 rushing yards must hit U38.5");
assert.equal(gradeOverUnder(38.5,38.5,"U"),"PUSH","An exact under line must push");
assert.equal(gradeOverUnder(40,38.5,"U"),"MISS","An under pick above its line must miss");
assert.equal(gradeOverUnder(40,38.5,"O"),"HIT","An over pick above its line must hit");
assert.equal(gradeOverUnder(26,38.5,"O"),"MISS","An over pick below its line must miss");
assert.ok(app.includes("gradeParlayOverUnder(total,threshold,line[1].toUpperCase())"),"Combined-yard props must use shared U/O grading");
assert.ok(app.includes("gradeParlayOverUnder(value,threshold,overUnder[1].toUpperCase())"),"Passing-TD props must use shared U/O grading");
assert.ok(app.includes("gradeParlayOverUnder(value,threshold,overUnder?.[1].toUpperCase())"),"Standard yardage/counting props must use shared U/O grading");
const underPicks = parlayWeeks.flatMap((week,weekIndex)=>week.flatMap((managerPick,managerIndex)=>(Array.isArray(managerPick)?managerPick:[managerPick]).filter(pick=>/\bU\s*\d/i.test(pick)).map(pick=>({week:weekIndex+1,manager:parlayManagers[managerIndex],pick}))));
assert.ok(underPicks.length >= 8, "Historical under picks must remain covered by regression tests");
for (const {week,manager,pick} of underPicks) {
  const match=pick.match(/\bU\s*(\d+(?:\.\d+)?)/i);
  assert.ok(match, "Under line should parse for Week "+week+" "+manager+": "+pick);
  assert.equal(gradeOverUnder(Number(match[1])-1,Number(match[1]),"U"),"HIT","Below-line value should hit Week "+week+" "+manager+": "+pick);
  assert.equal(gradeOverUnder(Number(match[1])+1,Number(match[1]),"U"),"MISS","Above-line value should miss Week "+week+" "+manager+": "+pick);
}
assert.match(app, /"jakory croskey merritt":"Jacory Croskey-Merritt"/i, "Common Jakory misspelling must normalize to the canonical Jacory player");
// Kenneth Walker's settled parlay picks in PENDING.
assert.match(app, /candidatesByName\.get\(name\)\.push\(\[String\(id\),p\]\)/);
assert.match(sleeperPlayersApi, /player_id: String\(id\)/);
const resolverMatch = app.match(/function parlayPlayerEntry\(players, fullName\)\{([\s\S]*?)\n\}/);
const normalizeNameMatch = app.match(/function normalizeParlayPlayerName\(value\)\{([\s\S]*?)\n\}/);
const overrideMatch = app.match(/const PARLAY_PLAYER_ID_OVERRIDES = (\{[^;]+\});/);
const profileMatch = app.match(/const PARLAY_PLAYER_PROFILES = (\{[^;]+\});/);
assert.ok(resolverMatch && normalizeNameMatch && overrideMatch && profileMatch, "Parlay player resolver fixtures are missing");
const resolver = new Function("PARLAY_PLAYER_ID_OVERRIDES","PARLAY_PLAYER_PROFILES","normalizeParlayPlayerName","PARLAY_PLAYER_INDEX",
  resolverMatch[0] + "\nreturn parlayPlayerEntry;");
const normalizeName = new Function("value", normalizeNameMatch[1]);
const resolvePlayer = resolver(new Function("return "+overrideMatch[1])(),new Function("return "+profileMatch[1])(),normalizeName,new WeakMap());
const kennethDirectory = {
  "4634": {player_id:"4634",full_name:"Kenneth Walker III",first_name:"Kenneth",last_name:"Walker",position:"RB",team:"SEA"},
  "8151": {player_id:"4634",full_name:"Kenneth Walker III",first_name:"Kenneth",last_name:"Walker",position:"RB",team:"KC"}
};
assert.equal(resolvePlayer(kennethDirectory,"Kenneth Walker III")?.[0],"8151",
  "Kenneth Walker must resolve to the canonical directory key, not the stale nested ID 4634");
assert.match(app, /"kenneth walker": \{position:"RB",team:"KC"\}/);
const identityMatch = app.match(/function parlayPickIdentity\(raw\)\{([\s\S]*?)\n\}/);
assert.ok(identityMatch, "Parlay pick identity helper is missing");
const identityFn = new Function("PARLAY_TEAM_ALIASES","PARLAY_PLAYER_ALIASES","normalizeParlayPlayerName",identityMatch[0]+"\nreturn parlayPickIdentity;");
const identifyPick = identityFn({},new Function("return "+app.match(/const PARLAY_PLAYER_ALIASES = (\{[\s\S]*?\n\});/)[1])(),normalizeName);
assert.deepEqual(identifyPick("Jacory Croskey-Merritt anytime TD"),{name:"Jacory Croskey-Merritt",team:false},"Hyphenated Jacory Croskey-Merritt must resolve to the canonical player alias");
assert.deepEqual(identifyPick("Jakory Croskey-Merritt anytime TD"),{name:"Jacory Croskey-Merritt",team:false},"Common Jakory spelling variant must resolve to the canonical player alias");
const jacoryFallback = resolvePlayer({},"Jacory Croskey-Merritt");
assert.equal(jacoryFallback?.[0],"12533","Jacory Croskey-Merritt should resolve to Sleeper ID 12533 even when absent from a directory snapshot");
assert.equal(jacoryFallback?.[1]?.position,"RB");
assert.equal(jacoryFallback?.[1]?.team,"WAS");


 // Playoff status tags must use actual standings wins and a dynamic
 // remaining-games threshold (one head-to-head plus one median result/week).
 const clinchMatch = app.match(/function getClinchedStandingStatus\(standings,index,remainingGames\)\{([\s\S]*?)\n\}/);
 assert.ok(clinchMatch, "Mathematical clinch helper is missing");
 const getClinchStatus = new Function("standings","index","remainingGames",clinchMatch[1]);
 const makeStandings = wins => wins.map((wins,i)=>({id:i+1,wins}));
 assert.equal(getClinchStatus(makeStandings([20,19,19,19,19,19,19,18,18,18,18,18]),0,4), null,
   "A four-win lead must not clinch the #1 seed with four games remaining");
 assert.equal(getClinchStatus(makeStandings([20,15,14,13,12,11,10,9,8,7,6,5]),0,4), "first",
   "A five-win lead over second must clinch the #1 seed with four games remaining");
 assert.equal(getClinchStatus(makeStandings([20,19,14,13,12,11,10,9,8,7,6,5]),1,4), "bye",
   "A five-win lead over third must clinch the bye for the second seed");
 assert.equal(getClinchStatus(makeStandings([20,19,18,17,16,15,10,9,8,7,6,5]),5,4), "playoffs",
   "A five-win lead over seventh must clinch a playoff berth for the sixth seed");
 assert.equal(getClinchStatus(makeStandings([20,19,18,17,16,15,10,9,8,7,6,5]),6,4), "eliminated",
   "A five-win deficit to sixth must eliminate the seventh seed");
 assert.equal(getClinchStatus(makeStandings([20,17,16,15,14,13,12,11,10,9,8,7]),0,2), "first",
   "The clinch threshold must shrink to three wins when two games remain");
 assert.equal(getClinchStatus(makeStandings([20,18,18,18,18,18,17,16,16,16,16,16]),0,2), "playoffs",
   "A two-win lead must not clinch #1 with two games remaining, even when the playoff berth is clinched");
 assert.match(app, /const remainingGames=2\*Math\.max\(0,playoffStart-week-1\)/);
 assert.match(app, /getClinchedStandingStatus\(standings,i,remainingGames\)/);
 assert.match(app, /getClinchedStandingStatus\(teams,i,remainingGames\)/);

// The playoff predictor must render each archived edition in that week's
// actual standings order, not by playoff probability or projected seed.
assert.match(app, /const standingRankByRosterId=new Map\(actualStandings\.map\(\(team,index\)=>\[Number\(team\.id\),index\]\)\)/);
assert.match(app, /const orderedResults=results\.slice\(\)\.sort\(/);
assert.match(app, /orderedResults\.map\(\(r,i\)=>/);


console.log(`Core regression checks passed: app.js parses; ${tabs.length} navigation tabs match ${panels.length} panels; Sleeper startup and current-week logic are present.`);

 // Previously published power-ranking editions must bypass the reveal gate.
 assert.match(app, /isHistoricalEdition=hasEdition&&week<latestPublishedWeek/);
 assert.match(app, /reveal\.hidden=!hasEdition\|\|isHistoricalEdition/);
 assert.match(app, /if\(isHistoricalEdition\)[\s\S]*?stage\.classList\.add\("revealed"\)/);

 // Re-entering the latest edition must restore the reveal control after a prior reveal.
 assert.match(revealScript, /button\.style\.display="";button\.disabled=false;button\.hidden=false/);
