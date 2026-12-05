---
id: 011
title: "Deals city pages: the footer sits inside a stray link, Guides misaligned on phones"
status: fixed
priority: p1
created: 2026-12-06
updated: 2026-12-06
source: owner
repo: ffly-site
files: src/views/Deals.astro, scripts/check-legal.mjs
release:
---

# BUG 011 - Deals city pages: the footer sits inside a stray link

> **TL;DR**: Astro's compiler re-opens an `<a>` after a `</template>` when the template's link has an `{expression}`
> child. On all 182 deals city pages (14 cities in 13 languages), the two price-history link templates emitted an
> unclosed `<a class="hist">` just before `<footer>`. The browser made that link a grid item of the footer's columns, so
> on phones Guides landed in the second column instead of on top. The links now take their text with `set:text`, and
> `check-legal` fails on any `<a>` right after a `</template>`.

## Symptom
Owner screenshot, 2026-12-06, ffly.app/deals at 390 px: FFLY spanned the full width, Guides sat in the right column,
Legal was underneath.

## Reproduction
`curl -s https://ffly.app/deals/ber`: `</template><a class="hist" href="#price-history"> <footer …>`. Minimal case
through `@astrojs/compiler` `transform`: `<template><a>{t}</a></template>` followed by a component emits
`</template><a>`. A `<span>{t}</span>` gives no stray tag, nor does a link with static text.

## Fix
In `Deals.astro`, `history-locked-template` and `history-open-template` use `<span set:text={…} />`. `check-legal`
asserts that no built page has `</template>` followed by `<a`.

## Verification
The footer's grid children are `NAV,NAV,DIV` and the footer is not inside a link, on `/deals/ber` and `/de/deals/lon` at
390 and 1280 px. `npm test` passes: 350 tests, the build and check-legal.
