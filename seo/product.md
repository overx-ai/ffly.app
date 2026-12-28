# Product definition — ffly

Source of truth: ffly-site `src/app.ts`, ios-ffly `fastlane/metadata/en-US`. Update in the same commit as a product change.

## One-line pitch
ffly finds the order and dates that make a multi-city trip cost the least, with sensible flight times. For people who want to see several cities in one trip without overpaying or losing sleep.

## Platforms
- iOS: yes (iPhone, iOS 17 or later; iPad layouts exist)
- Android: no
- Web: yes, a free search at ffly.app/search (limits come from `/meta`, so copy names no count; on 2026-11-06 the free web tier showed every route unlocked)

## Pricing
- Free: 3 searches in the app. Shows the cities in the cheapest order, the nights in each and the total price. Other routes show only price and city count.
- ffly Pro: every route in full (dates, flight times, airlines, booking links) and no 3-search limit. Weekly or yearly subscription, or a one-time Lifetime purchase. Priced in the app in local currency. Never quote a price. No free trial.

## Features that EXIST
- Pick a start, one or more places to finish, and the cities to visit (each a must or a maybe; a maybe is dropped when leaving it out makes the trip cheaper). Use the word "must/maybe" only inside articles that explain how to plan, never as a headline claim.
- A travel window and nights per city (a minimum and a maximum).
- What matters most: Best schedule, Balanced or Cheapest. Routes are ranked by that choice.
- Favours sensible flight times over pre-dawn wake-ups and midnight landings. Counts a midnight landing as the hotel night it costs you, even on Cheapest.
- Direct flights only, or a cap on connections. Pin a city to fixed days (e.g. a concert).
- Shows early starts, late arrivals and daylight in each city on routes that have them (Pro shows details).
- Fares from Ryanair, Wizz Air, airBaltic, Volotea and more. You book each flight on the airline's site or a booking site.
- Notifies you when routes are ready. Up to 20 saved trips.
- Pro: exclude a sold-out flight and plan again.
- Saved routes (compare 2 or 3 side by side) and share a route as a link; the link opens the app on iPhone and pre-fills the search on ffly.app. (1.0)

## Features from app 1.1.0 (live on the App Store since 2026-11-23)
Source: ios-ffly specs 039-045, ffly-api 1.17.0 `constants.py` (DEAL_TIERS, BASELINE_*, DEALS_*).
- **Deals**: each deal has Book and Plan a trip (opens the planner with that city), in the app and on the web. Fares from your airports (up to 5 cities) that are at least 20% below the route's usual price, one way or round trip. Labels: Good (20% or more below), Super (35%), Incredible (50%).
- **Usual price**: the median of a route's daily lowest fares for that month's departure days we've seen, once at least 7 days have a price; extreme outliers (error fares) are dropped first. Say "what the route usually costs in the fares we've seen", never "the average price".
- A deal is listed only while its fare was seen in the last 30 hours. Each shows when it was found.
- Every deal is free, in the app and on the web, as soon as it's found (owner 2026-12-05, ffly API 1.29.0, site spec 024). Only deal alerts and price history for every route are ffly Pro.
- Deals from big hubs are always ready (London, Berlin, Paris, Barcelona, Madrid, Rome, Amsterdam, Warsaw, Stockholm, Copenhagen, Oslo, Helsinki and Lisbon). Vilnius has a page and deals too, but joins the always-ready hubs only with 1B-bots spec 736: until then it lapses 30 days after the last request for it. Any other city fills in after its first request, which can take hours. Never promise instant deals for every airport.
- Pro: deal alerts, a push when a new deal leaves from your airports; tapping it opens the deal.
- Free since 2026-12-05: Explore (where you can go within a budget), a price calendar per route (tap a day to search it), Mini trips (2 to 3 city loops from home, 2 to 4 nights each, each leg with its own Book).
- Pro: price history for every route (anyone sees one open route per city each day); on the web a click on a flight in the search results opens its route's history.
- Follow a search: a push when a followed search finds routes or gets cheaper; Settings lists the searches you follow. (ios-ffly spec 039 still in progress: no real push confirmed on a phone yet. Describe, don't headline, until it is.)
- Date filters on Deals: this weekend, two weeks, this month, or a range.

## Features that DO NOT exist (the hallucination fence)
- Booking inside the app; selling tickets; being a travel agent
- Hotels, trains, buses, car hire, packages
- Android app
- Price predictions, or "book now or wait" advice (price history charts exist: they show past fares only)
- Alerts on a single route nobody searched or followed
- Bag fees in the total (fares may not include baggage)
- Accounts or sign-in in the app (web sign-in exists only for ffly Pro on ffly.app); shared trip pages or group planning
- "Unlimited" searches
- Any airline partnership or affiliation

## Things we never claim
- A guaranteed cheapest price, a saving the search did not measure, "always", "best app"
- That fares are live or exact (they are indicative; confirm where you book)
- Medical benefits of sleep
- That one priority is the right way to travel

## Author
- Name: Yauheni Malashchytski
- Bio line: Built ffly after planning a one-month multi-city trip on a short visa.
- URL: https://overx.ai
