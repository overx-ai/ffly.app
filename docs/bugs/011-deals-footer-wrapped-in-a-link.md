---
id: 011
title: "Deals city pages: the footer sits inside a stray link, Guides misaligned on phones"
status: fixed
priority: p1
created: 2026-12-06
updated: 2026-12-06
source: owner
repo: ffly-site
files: src/views/Deals.astro, src/components/SearchForm.astro, scripts/check-legal.mjs
release:
---

# BUG 011 - Deals city pages: the footer sits inside a stray link

> **TL;DR**: Astro's compiler re-opens a formatting element (`a`, `b`, `em`…) that has an `{expression}` child inside
> a `<template>`. On all 182 deals city pages, a stray unclosed `<a class="hist">` wrapped the footer, so on phones
> Guides landed in the second column. On all 26 search pages, two templates carried a harmless empty copy. Each element
> now takes its text by `set:text`; `check-legal` `STRAY_FORMATTING` fails the build on either shape.

## Symptom
Owner screenshot, 2026-12-06, ffly.app/deals at 390 px: FFLY spanned the full width, Guides sat in the right column,
Legal was underneath.

## Reproduction
`curl -s https://ffly.app/deals/ber`: `</template><a class="hist" href="#price-history"> <footer …>`. Minimal case
through `@astrojs/compiler` `transform`: `<template><a>{t}</a></template>` followed by a component emits
`</template><a>`. A `<span>{t}</span>` gives no stray tag, nor does a link with static text.

## Fix
- `Deals.astro`: `history-locked-template` and `history-open-template` use `<span set:text={…} />`.
- `SearchForm.astro`: `leg-row-template` (Book) and `locked-row-template` (Open in the app) use `set:text` on the `<a>`.
  Their stray was an empty `<a>` before `</template>`, which `clone()` skipped (`content.firstElementChild`).
- `check-legal` `STRAY_FORMATTING` matches a formatting tag right after `</template>`, or an empty one right before it.
  The compiler can also drop the copy inside the next element, which no HTML check can tell from real markup. A
  compile-time test would catch that too, but `@astrojs/compiler` would then need to be a declared dependency, so the
  owner decides.

## Verification
The footer's grid children are `NAV,NAV,DIV` and the footer is not inside a link, on `/deals/ber` and `/de/deals/lon` at
390 and 1280 px. `npm test` passes: 350 tests, the build and check-legal. The built search pages hold no `</tr><a`.
