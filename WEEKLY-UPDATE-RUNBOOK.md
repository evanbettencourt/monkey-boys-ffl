# Weekly Update Runbook

Use this checklist whenever the league manager says a fantasy/NFL week is complete. The user can trigger it by saying "Week N is over" or "Run the weekly update."

## Source of truth and week handling

- Repository: `evanbettencourt/monkey-boys-ffl`, default branch `main`.
- Sleeper league ID: `1313563024161787904`.
- Distinguish the latest fully completed NFL/fantasy week from Sleeper's active week. Sleeper rolls its active week at 12:00 a.m. Eastern Tuesday.
- Verify completion from actual Sleeper matchup scores and NFL game finals; do not assume a week is complete from the calendar alone.
- The League page defaults to the latest fully completed week, bounded by Sleeper's active week. An in-progress week must not replace the latest completed week. Historical views must remain selectable.

## Weekly work checklist

1. **League / standings**
   - Verify Sleeper league, users, and all 12 rosters load.
   - Verify the latest completed week's matchup scores are complete.
   - Confirm head-to-head and median records, standings, points, and weekly results reflect the completed week.
   - Confirm the active-week default and historical week selector behave correctly.

2. **Power Rankings**
   - Identify whether a new weekly edition is ready.
   - Preserve weekly rank movement and the established team-context (not player-focused) blurb style.
   - Do not invent rankings, ordering, or blurbs. If the user has not supplied/approved the new edition content, report **Needs user input** and leave the prior published edition intact.
   - Ensure historical editions remain accessible and historical editions do not require the reveal gate.

3. **Playoff Picture**
   - Refresh the archived playoff-prediction edition for the latest completed week.
   - Use actual standings for mathematical status tags only; do not label a team clinched/eliminated based on simulation odds.
   - Keep the existing reseeding explanation: #1 plays the lowest remaining seed and #2 plays the highest remaining seed after Round 1.
   - Do not change simulation methodology, odds, or projections unless explicitly requested.
   - Check the playoff edition archive and standings-order display.

4. **Parlay Picks**
   - Add the new week's picks only when provided by the user, preserving manager order and the named placer.
   - Verify each player against Sleeper's player directory and use canonical directory map keys/verified overrides.
   - Confirm settled results resolve; investigate any remaining PENDING items and distinguish incomplete stats from missing player IDs.
   - Do not modify prior weeks' picks.

5. **Other pages**
   - Check Schedule week/date labels and relevant week navigation.
   - Leave Rules, Hall of Fame, Lottery, and other unrelated content unchanged unless the completed week supplies new data for them.

6. **Validation and deployment**
   - Run the JavaScript syntax check and core regression tests.
   - Check the production smoke test for homepage, Sleeper league/users/rosters, and navigation.
   - Confirm the GitHub Actions result and Cloudflare Pages production deployment status before calling the site published.
   - If a check fails, report the exact failing component and do not mark the update fully complete.

## Required status report

Return a status for every section, using only:
- **Updated / verified**
- **Already current**
- **Needs user input**
- **Blocked / failed**
- **Not applicable**

Report League/standings, Power Rankings, Playoff Picture, Parlay Picks, Schedule, Other pages, Regression tests, Production smoke test, and Cloudflare deployment separately. Include the completed week, active week, commit, and deployment result when verified. Clearly distinguish a code push from a successful production deployment.
