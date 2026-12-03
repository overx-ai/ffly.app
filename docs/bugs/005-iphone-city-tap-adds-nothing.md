---
id: 005
title: "On iPhone, tapping a city in the phone city sheet adds nothing"
status: fixed
priority: p1
severity: high
created: 2026-12-03
updated: 2026-12-03
source: owner (phone screenshot, Threads in-app browser)
repo: ffly-site
files: src/scripts/combobox.ts, tests/combobox.test.ts
---

# 005 - On iPhone, tapping a city in the phone city sheet adds nothing

> **TL;DR** — In the iPhone city sheet ("Добавить город", opened from Threads), tapping a row such as London added nothing. Rows were picked only on `click`, and iOS can drop the click of a tap while the keyboard closes and the sheet moves under the finger. A finger now picks on lift.

## Symptom
On ffly.app/ru/search, opened in the Threads in-app browser on an iPhone, tap "Добавить город" and then tap the London row (for example on "STN"). Expected: London is added as a chip and "Готово" appears. Actual: nothing changes. The same steps add London in Chromium with phone emulation and touch.

## Root cause
`Combobox` picked a row only from a `click` on the list. On iOS with the software keyboard up, the tap blurs the input and the keyboard starts to close. That resizes the visual viewport, and `fitToViewport` moves the fixed sheet between the touch and the click iOS synthesizes, so iOS drops the click or delivers it outside the row. This was not reproduced on a device: idb cannot send taps with Xcode 27.1, because SimulatorKit is missing.

## Fix
A finger picks its row on `touchend` when it lifted less than 10 px from where it touched (`isTap`), and cancels that touchend, so no click follows. The click would otherwise land on whatever took the row's place: the next city in the redrawn list, or the page under a sheet that closed. A touch the browser already treats as a scroll is not cancelable and never picks. A mouse and the keyboard keep their old path.

## Regression test
`tests/combobox.test.ts` › `isTap`: a still finger picks, a 40 px drag does not. In Chromium with phone emulation, one tap adds exactly one city, a drag adds none, a tap that closes the From sheet clicks nothing on the page beneath, and desktop click and Enter still pick. Device check: the owner taps a city in Threads on their iPhone.
