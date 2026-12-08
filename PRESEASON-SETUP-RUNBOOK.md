# Preseason Setup Runbook

Use this workflow before the start of a new fantasy season. The user can trigger it by saying "Get the site ready for the new season" or "Run the preseason setup."

The workflow has two stages:

1. **Preseason audit:** inspect the league and site, identify what needs to change, and report the findings. This stage is read-only.
2. **Season launch:** after the user approves the proposed changes, apply the season-specific updates, run validation, and confirm whether the site is ready for Week 1.

Do not perform destructive resets or publish a new season state during the audit.

## Source of truth and season handling

- Repository: `evanbettencourt/monkey-boys-ffl`, default branch `main`.
- Sleeper league ID: `1313563024161787904`.
- Use Sleeper as the source of truth for the current league season, league settings, members, rosters, matchups, and scoring configuration.
- Confirm the season year and league's active status. Do not assume Sleeper has renewed or advanced the league merely because the NFL calendar has moved into a new year.
- Compare the new season's settings with the prior season and call out differences. Do not silently carry forward settings that Sleeper has changed.
- Keep the previous season's records and archives available. A new season must start clean without erasing history.

## Stage 1: Preseason audit (read-only)

### 1. Sleeper league and membership
- Verify the configured league ID resolves to the intended league.
- Confirm the season year and league status.
- Verify all 12 manager accounts and team/roster mappings.
- Identify departed, new, renamed, or changed managers and teams.
- Confirm all rosters load and player identities resolve through Sleeper's player directory.
- Compare scoring settings, roster positions, lineup requirements, bench/IR slots, divisions (if used), playoff-team count, regular-season length, and tiebreakers with the prior season.
- Report any differences or missing configuration. Do not assume the prior year's settings remain correct.

### 2. League page and weekly defaults
- Check standings, records, matchup navigation, weekly scores, and historical week selection.
- Identify any hard-coded prior-season year, week, team, or manager references.
- Confirm the intended new-season default behavior: before Week 1 begins, show the appropriate preseason/empty state; once the season is underway, default to the latest fully completed week rather than an in-progress week.
- Preserve access to prior seasons and weeks.

### 3. Power Rankings
- Confirm prior-season editions remain archived and accessible.
- Identify the correct season/year and Week 1 destination for the new edition.
- Check weekly movement display and the established team-context (not player-focused) blurb style.
- Do not invent or automatically generate editorial rankings, rank ordering, or blurbs. The Week 1 edition remains unpublished until the user supplies or approves its content.

### 4. Playoff Picture
- Confirm prior-season weekly prediction archives remain accessible.
- Verify the new season's playoff format, number of playoff teams, and reseeding explanation against current league rules.
- Preserve the reseeding rule: after Round 1, #1 seed plays the lowest remaining seed and #2 seed plays the highest remaining seed.
- Identify any season-specific archive reset or initialization needed.
- Do not alter simulation methodology, probabilities, projections, or historical editions as part of setup.
- Do not display clinched/eliminated tags before mathematical qualification/elimination is possible and verified.

### 5. Hall of Fame and historical data
- Verify prior-season career totals and honors remain intact.
- Confirm the new season will append to cumulative career history rather than reset it.
- Check that manager-to-roster attribution can be preserved by season if managers or team ownership have changed.
- Identify any new-season initialization needed without modifying past honors or records.
- Do not add future-season appearances, awards, or achievements.

### 6. Parlay Picks
- Confirm prior-season picks and settled results remain available.
- Identify the new season's week/pick data structure and ensure it does not inherit stale pending picks or results from the prior season.
- Verify the player-directory lookup and canonical player-ID resolution path, including any verified override/alias handling.
- Do not create picks. New-season picks must come from the user.
- Do not rewrite or delete historical picks or settlement results.

### 7. Schedule and NFL calendar
- Verify the schedule source and season dates for the upcoming NFL season.
- Check regular-season, bye-week, and fantasy playoff/championship week labels against the league's actual configuration.
- Identify stale dates or hard-coded season labels.
- Do not guess dates or playoff weeks when the league schedule/settings are not yet available.

### 8. Reliability and code readiness
- Review existing tests and identify season rollover assumptions that need coverage.
- Check player-directory resolution, matchup/standings retrieval, archive navigation, and empty/preseason states.
- Identify GitHub Actions workflows, scheduled jobs, and Cloudflare Pages configuration that may contain prior-season assumptions.
- Do not change production code during the audit.

### Audit report and approval gate

Return a concise but complete report with each section marked:
- **Ready**
- **Changes needed**
- **Waiting on Sleeper / NFL data**
- **Needs user decision**
- **Blocked / failed**

Include the proposed code/data changes, any differences in league settings, any missing inputs, and any actions that could affect production or historical data.

Stop after the audit. Ask the user to approve the proposed season-launch changes before applying them. If no changes are needed, say so and ask whether they want the launch validation performed.

## Stage 2: Season launch (after approval)

Apply only the changes the user approved.

### 1. Initialize the new season safely
- Update season-specific configuration to the verified Sleeper season.
- Initialize new-season week data, archives, and defaults only where required by the existing application design.
- Ensure the League page presents the correct preseason/Week 1 state and transitions to the latest completed week once games are final.
- Ensure historical season/week selectors still work.
- Never delete or overwrite prior-season data to make room for the new season.

### 2. League and roster verification
- Recheck all 12 managers, rosters, team names, league settings, scoring, and player identities against Sleeper.
- Verify the site reflects the actual new-season configuration rather than blindly copying last year's settings.
- Confirm standings and matchup pages handle the preseason state correctly and populate when Week 1 data becomes available.

### 3. Initialize feature areas
- **Power Rankings:** create the new-season Week 1 slot/archive only if supported by the existing design; leave it unpublished until the user provides or approves rankings and blurbs.
- **Playoff Picture:** initialize a clean new-season archive while retaining all prior-season editions; verify playoff format and reseeding.
- **Hall of Fame:** retain cumulative career totals and historical honors; do not reset.
- **Parlay Picks:** initialize the new season without carrying forward stale pending picks/results; wait for user-submitted picks.
- **Schedule:** update season/week/date labels from verified NFL and league data.

### 4. Tests and production readiness
- Run JavaScript syntax checks and the full relevant regression suite.
- Add or update regression tests for season rollover, historical archive preservation, empty/preseason states, manager/roster mapping, player-directory resolution, and cumulative Hall of Fame behavior when code changes affect them.
- Smoke-test homepage, League/standings, Power Rankings, Playoff Picture, Hall of Fame, Parlay Picks, Schedule, and historical navigation.
- Verify GitHub Actions checks pass.
- Confirm Cloudflare Pages production deployment completed and inspect the deployed site.
- A successful commit or code push is not proof of production deployment. If deployment or smoke testing cannot be verified, report the site as not yet confirmed ready.

## Safety rules

- **Audit first; launch only after approval.**
- Preserve every prior season's standings, weekly editions, picks, results, and Hall of Fame history.
- Hall of Fame totals are cumulative across seasons; never reset career totals at preseason.
- Do not carry stale weekly data, unresolved picks, or prior-season active-week defaults into the new season.
- Do not invent manager changes, scoring settings, dates, picks, rankings, blurbs, or historical outcomes.
- Do not change league rules or simulation methodology unless the user explicitly approves that separate change.
- Make initialization idempotent: rerunning launch checks must not duplicate archives, records, or entries.
- If Sleeper has not renewed the league or the NFL schedule is not yet available, complete only the checks supported by current data and clearly list what must wait.

## Required season-launch status report

Report each item separately using:
- **Updated / verified**
- **Already current**
- **Needs user input**
- **Waiting on Sleeper / NFL data**
- **Blocked / failed**
- **Not applicable**

Include:
- Season year and Sleeper league status
- Managers, rosters, and team mappings
- Scoring and league settings comparison
- League page and week defaults
- Power Rankings archive / Week 1 readiness
- Playoff Picture format and archive
- Hall of Fame preservation
- Parlay Picks initialization and player-directory checks
- Schedule and NFL dates
- Regression tests
- Production smoke test
- GitHub Actions and Cloudflare deployment

Clearly distinguish the read-only audit, approved code/data changes, successful tests, and verified production deployment. State whether the site is **Ready for Week 1**, **Ready with known limitations**, or **Not ready**, and list any remaining actions.
