---
status: current
created: 2026-12-08
updated: 2026-12-08
---

# 003 - Search engines: Google, Bing, IndexNow

> **TL;DR** — ffly.app and ffly.by are separate sites in Google Search Console (`sc-domain:ffly.app`, `sc-domain:ffly.by`) and Bing Webmaster Tools (imported from Search Console on 2026-12-08), and IndexNow pings both. `/seo review` and `/seo refresh` read Google and Bing together through first-party scripts. Nothing to do; Bing reports fill in a few days after the import.

**Prerequisites**: [001 - Deployment](001-deployment.md), [002 - Design, palette and guides](002-design-and-guides.md) (the `seo/` pipeline)

## Overview
The site code knows nothing about search engines beyond `sitemap.xml`, `robots.txt` and the IndexNow key file. Everything else runs on the owner's Mac from the `/seo` skill (`~/.claude/skills/seo/`):
- the launchd jobs (`ai.overx.seo.daily` at 08:00, `ai.overx.seo.weekly` Mondays at 09:00);
- the scripts.

Every script talks only to the engine's own API, as the owner. Never wire a third-party MCP server or SaaS into Search Console or Bing data.

## The two sites
| | ffly.app | ffly.by |
|---|---|---|
| `sites.json` name | `ffly` | `ffly-by` |
| Search Console | `sc-domain:ffly.app` | `sc-domain:ffly.by` |
| Bing Webmaster | `https://ffly.app/` | `https://ffly.by/` |
| Sitemap | `https://ffly.app/sitemap.xml` (no `/ru`) | `https://ffly.by/sitemap.xml` |
| IndexNow key | `public/b2e677149fd771a4fcbee7aa04cec3ff.txt` | the same file, served on ffly.by |
| Weekly guide | any `GUIDE_LANGS` language except ru | ru only |

Russian guides are built from `src/content/guides/ru/` on both hosts, but their live URL is `https://ffly.by/guides/{slug}`. ffly.app's `/ru/*` pages are `noindex` with a canonical to ffly.by. `seo/published.md`, IndexNow and inspection therefore always use the ffly.by URL.

## Scripts
**Files**: `~/.claude/skills/seo/scripts/gsc.py`, `~/.claude/skills/seo/scripts/bing.py`, `~/.claude/skills/seo/sites.json`

| Script | Talks to | Auth | Used for |
|---|---|---|---|
| `gsc.py` | Search Console API | gcloud ADC, the owner's Google login | `perf`, `inspect`, `sitemap`, `daily` |
| `gsc.py indexnow` | api.indexnow.org (Bing, Yandex and others) | the public key file | new and changed URLs |
| `bing.py` | Bing Webmaster API | the owner's API key, macOS Keychain service `bing-webmaster` | `sites`, `pages`, `perf` (read-only) |

Bing reports arrive in weekly buckets. `bing.py` sums them over the requested window and weights position by impressions. Its output uses the same columns as `gsc.py perf`, so the two join on page or query.

## How the data is used
```
daily job   sitemap ─► IndexNow (changed URLs) ─► GSC sitemap + inspect ─► notification
weekly job  one new guide per site ─► IndexNow + sitemap        (never edits live pages)
/seo review GSC pages + Bing pages ─► verdict per page (retitle / refresh / learn / prune / hold), source G, B or both
/seo refresh <slug>
            GSC + Bing queries for the URL ─► clusters ─► covered / weak / missing / wrong-intent
            ─► SERP check ─► report ─► owner's OK ─► edit ─► IndexNow + sitemap
```
- A page with Bing impressions is never pruned on missing Google data alone.
- A `wrong-intent` cluster becomes a `keywords.md` idea for its own page.
- Live pages change only after the owner approves the report.

## Setup history
| Date | Step |
|---|---|
| 2026-10 | Search Console domain property `ffly.app`, daily and weekly jobs |
| 2026-12-07 | `ffly-by` added to `sites.json`; `sc-domain:ffly.by` sitemap submitted, home page indexed |
| 2026-12-08 | Bing Webmaster import from Search Console (all six owner sites verified), `bing.py` and the query-coverage step |

Yandex Webmaster is not set up. Yandex gets ffly.by through IndexNow only.
