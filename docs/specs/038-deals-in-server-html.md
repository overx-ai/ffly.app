---
id: 038
title: "Deals pages carry real fares in their HTML"
status: approved
priority: p1
created: 2026-12-22
updated: 2026-12-22
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 038 - Deals pages carry real fares in their HTML

> **TL;DR** — Every deals page ships an empty board: blank rows and "Looking for deals…", filled by `deals.ts` in the
> browser. Search engines and AI crawlers that don't run our script see about 246 near-identical pages with no fare.
> Print the top deals at build time and rebuild once a day. `deals.ts` still replaces them on load.
> **Blocked on the owner:** one Vercel deploy hook per project (ffly.app, ffly.by).

## Why
- Search Console, 28 days to 2026-12-20, ffly.app: 156 deals pages, 3,401 impressions, 3 clicks. Most locale pages sit
  past position 40; `/deals/lis`, `/deals/to/bali` and `/deals/to/bangkok` rank 7 to 10 and still get no clicks.
- `~/.claude/skills/seo/SKILL.md` Step 8: content that appears only after client JS is invisible to most AI crawlers.

## Requirements
1. `/deals/{city}` and `/deals/to/{place}` print up to `DEALS.placeholderRows` real rows in `#deal-rows`, in every
   language of the edition: place, dates, fare, usual price, percent below, tier, found time, Plan a trip link.
   `/deals` has no cities at build time and keeps its placeholders.
2. The same cell text in both places: move the text of `dealRow()` in `src/scripts/deals.ts` into one DOM-free, tested
   function in `deals-state.ts`, used by the script and by `DealRow.astro`. Never write it twice.
3. The found time is an absolute date in the page's language. "3 hours ago" would be false by the next day.
4. No `book_url` in the built HTML: a day-old booking link can point to a fare that's gone. The script adds Book.
5. The build asks the API once per city set and direction, not once per page and language, with a short timeout.
   API down, 422 or no deals → today's placeholders. A build never fails because of the API.
6. On load the script swaps in fresh deals. If its request fails, the built rows stay, with their found date.
   Nothing moves when the rows swap (spec and bug history: bugs 010, 013).
7. A daily rebuild of both projects through the deploy hooks, called from this Mac's existing `ai.overx.seo.daily`
   launchd job before it submits sitemaps. The hook URLs are secrets: Keychain, never the repo.
8. `lastmod` stays the date of a copy change. A daily fare change must not ping IndexNow for 246 URLs.

## Not in this spec
- Vercel ISR or server rendering. It would keep fares fresher, but these pages would leave the static output that
  `check-legal` and the tests read. Revisit only if a daily rebuild proves too stale.
- Removing pages. Four weeks after launch, list the hubs still at 0 clicks and ask the owner about `noindex`.

## Check
- `curl https://ffly.app/deals/to/bali` shows real fares inside `#deal-rows`, each with a found date.
- With the API host unreachable, `npm run build` succeeds and prints the placeholders.
- `npm test` green on both editions; `check-legal` accepts the rows (no source names, no Pro price).
- Compare with the numbers under **Why** four weeks after launch.
