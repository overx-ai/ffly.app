# App screenshots for /how-it-works

Validation log (owner, 2026-11-23: "validate each screenshot and ensure it contains what we need").
Source: `/capture` from ios-ffly `feat/capture-1-1-scenes`, `~/Movies/captures/ffly/<locale>/iPhone 17 Pro Max-<scene>.png`, 1320x2868.
Checked by the author (every en-US shot, full size) and by one independent reviewer per language group (12 languages, 120 shots).

## Must show, per scene

| Scene | Must be visible | en-US verdict (round 1) |
|---|---|---|
| search | start, cities marked must and maybe, where to finish | FAIL: only the Visit sheet, no From or Back to. Recapture with the sheet low over the form |
| options | travel window, min and max nights per city, a pinned city | PASS (7–21 May, 2–4 nights, Madrid fixed 12–13 May) |
| priority | Best schedule, Balanced, Cheapest, one selected | PASS |
| results | ranked trip: order, dates, total | PASS on content; red "price 18d old" badges, recapture on a fresh search |
| compare | two or three trips side by side | PASS |
| sleep | early or late markers, daylight | PASS (wake-up 3:30, in bed ~0:40, lands after midnight) |
| saved | saved trips | PASS on content; red "price 18d old" badges, recapture on a fresh search. No followed-search row exists in the app: alt says "Saved trips in the app" (owner, 2026-11-23) |
| deals | Berlin, tier chips, % below usual, usual price, Book, Plan a trip | PASS |
| mini-trips | 2–3 city loops, a Book on each leg | PASS |
| share | the app's share sheet with the link | PASS: "Every flight as text, with a link to ffly.app"; the URL itself is only in the system sheet |

## Every image

- No airline, fare-source or partner name: PASS, all 130 (OCR over every PNG plus visual review).
- No debug overlay: PASS. No status bar is drawn by test-rendered scenes, so nothing shows a wrong time.
- Language: PASS in all 12 non-English locales. pt-PT first rendered as Brazilian Portuguese (capture.py split the tag); recaptured as pt-PT, and capture.py now keeps the whole tag.
- No clipping, empty, loading or error states: PASS. Scrolling chip rows run off the edge by design.

## Round 1, per language (independent reviewers)

de, fr, es, it, nl, pt-PT, pl, ru, sv, da, nb, fi: 10/10 PASS each, apart from the three shared issues above.

Notes for the app (not blocking the site):
- ru results subtitle "Из Берлин и обратно" needs the genitive ("Из Берлина").
- ru deals "Plan a trip" reads "Новая поездка" ("New trip").
- nl "Je reis" title sits right, against the toolbar pill, on results and sleep.
- compare draws the better "1 stop" value in red in every language.

## Round 2 (2026-11-23)

- search recaptured with the Visit sheet low over the form: From, Visit, Back to, Lisbon and Madrid must, Rome maybe.
- One fresh real Berlin search (owner-approved, fares checked 2026-11-23) replaced the Nov 6 file; results, compare and saved recaptured in all 13 locales.
- Author: all four en-US shots PASS, no "price … old" badge. Independent reviewers: the 48 others PASS (pt-PT reads European Portuguese).

**Result: 130/130 PASS.** Encoded to `public/img/app/{lang}/{scene}-{300,600}.{avif,webp}` (largest: AVIF 600w 35 kB, WebP 600w 54 kB), pt and ru spot-checked against the PNGs, `missingShots()` empty, `APP_SHOTS_REQUIRED` on. The page says the flight dates, times and numbers are illustrative.
