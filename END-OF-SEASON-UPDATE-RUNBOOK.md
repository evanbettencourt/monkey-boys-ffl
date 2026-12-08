# End-of-Season Update Runbook

Use this workflow once the league's championship and any league-designated placement games are final. The user can trigger it by saying "The season is over" or "Run the end-of-season update."

This is a separate, one-time closeout workflow. Do not treat the end of the regular season, the start of the playoffs, or the championship matchup being scheduled as season completion.

## Source of truth and completion gate

- Repository: `evanbettencourt/monkey-boys-ffl`, default branch `main`.
- Sleeper league ID: `1313563024161787904`.
- Verify the championship game is final using Sleeper matchup results and the underlying NFL game finals.
- Verify any third-place/consolation/placement game that the league records as an official finish is also final.
- Confirm final standings and playoff bracket outcomes agree. Investigate missing, tied, corrected, or unsettled scores before proceeding.
- Do not finalize Hall of Fame career totals, championship history, or season-end awards while any required result is pending.
- If the user says the season is over but the data does not prove it, stop at the completion gate and report what remains unresolved.

## End-of-season checklist

1. **Final league standings and season record**
   - Capture the final regular-season standings, seeds, records, points for/against, and any league-specific median records or tiebreakers.
   - Preserve the distinction between regular-season standings and final playoff finish.
   - Verify manager-to-roster ownership for this season; historical honors must be attributed to the manager who actually managed the roster during that season, not simply the current team owner.
   - Do not overwrite historical seasons or infer missing historical results.

2. **Playoff bracket and final placements**
   - Verify every playoff matchup and final score through the championship and any recorded placement game.
   - Apply the league's reseeding rule: after Round 1, #1 seed faces the lowest remaining seed and #2 seed faces the highest remaining seed.
   - Confirm the champion, runner-up, and any third-place/other officially tracked finish.
   - Ensure the bracket display and any season recap use the verified results and correct reseeded paths.

3. **Hall of Fame**
   - Update career playoff appearances only after the playoff field and season participation are finalized.
   - Update championship wins only after the championship result is final.
   - Update runner-up and third-place finishes only when the corresponding official games/results are final and those categories are supported by the site's Hall of Fame model.
   - Reconcile each new honor against the season's actual manager/roster mapping to avoid assigning achievements to the wrong person.
   - Check for duplicate season entries and ensure rerunning this workflow is idempotent: one season contributes each honor only once.
   - Preserve all prior seasons. Do not fabricate or silently rewrite historical records.
   - If the Hall of Fame data model or source records do not clearly support a category, report it as needing review rather than guessing.

4. **Season archives and historical pages**
   - Ensure the completed season's standings, playoff results, and any supported season summary are archived and remain accessible.
   - Preserve prior weekly Playoff Picture editions and Power Rankings editions.
   - Do not create or invent a final Power Rankings edition. Publish one only if the user supplies or approves the rankings and blurbs.
   - Keep historical season selectors and older records working.

5. **Parlay Picks**
   - Verify all picks for the completed season have settled where the required official stats are available.
   - Investigate unresolved picks; distinguish missing player identity, incomplete stats, void/push rules, and genuinely unsettled results.
   - Do not alter the user's original picks or silently change prior results.
   - Do not add picks or retroactively modify a pick without user direction.

6. **Schedule and season labels**
   - Verify the Schedule page no longer presents the completed season's next week as upcoming.
   - Confirm dates, week labels, playoff/championship labels, and historical navigation are consistent.
   - Do not remove useful historical schedule data.

7. **Site-wide validation**
   - Run JavaScript syntax checks and core regression tests.
   - Add/update regression coverage for final standings, reseeding, Hall of Fame counting, manager attribution, and duplicate prevention when code changes affect those behaviors.
   - Smoke-test homepage, League/standings, Playoff Picture archive, Hall of Fame, Parlay Picks, Schedule, and historical navigation.
   - Confirm GitHub Actions checks pass.
   - Confirm Cloudflare Pages production deployment completed and verify the deployed site. A successful commit or code push alone is not proof of deployment.
   - If any validation fails, report the exact failure and do not call the closeout complete.

## Reruns and safety

- This workflow may be run more than once to reconcile late stat corrections or fix verified data errors.
- It must be safe to rerun: do not duplicate Hall of Fame entries, season archives, awards, or records.
- If an official stat correction changes a final result, update the affected records transparently and re-run the relevant tests.
- Never change simulation methodology, historical records, editorial rankings, league rules, or user-entered picks as an incidental part of season closeout.

## Required end-of-season status report

Report each item separately using:
- **Updated / verified**
- **Already current**
- **Needs user input**
- **Blocked / failed**
- **Not applicable**

Include:
- Season and completion-gate evidence
- Final regular-season standings
- Playoff bracket and champion / runner-up / placement results
- Hall of Fame playoff appearances and honors
- Season archives and historical pages
- Parlay Picks settlement
- Schedule / season labels
- Regression tests
- Production smoke test
- GitHub Actions and Cloudflare deployment

Clearly distinguish data/code updates, successful tests, and verified production deployment. List any unresolved items and the exact user input needed.
