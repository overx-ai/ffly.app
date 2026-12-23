# Anti-slop patterns: svenska (sv)

Loaded with `banned.md` for every `--lang sv` article (Step 6). Created 2026-11-03. One line per new pattern; remove or rewrite, never soften.

## Hype words
ultimat, den ultimata guiden, sömlös, banbrytande, revolutionerande, kraftfull (as filler), enkelt och smidigt (stacked), smidig (as filler), omfattande (as filler), holistisk, synergi, oumbärlig, avgörande (stacked), helt avgörande, i världsklass, nästa nivå, game changer, lås upp, ta din resa till nästa nivå, dyk ner i, världen av, landskapet (unless literal), resa (unless literal travel), magisk, oförglömlig, drömresa, dolda pärlor

## Corporate verbs
optimera (unless technical), facilitera, implementera, effektivisera, nyttja, utnyttja (as filler), säkerställa (stacked), möjliggöra (as filler)

## English calques and anglicisms
- "i slutet av dagen" (at the end of the day)
- "det är ingen hemlighet att", "låt oss vara ärliga", "utan vidare"
- "i dagens snabba värld", "i den digitala tidsåldern"
- "oavsett om du är nybörjare eller proffs"
- "i den här artikeln kommer vi att", "den här guiden kommer att visa dig"
- "kommer att" stacked for simple future where Swedish uses present tense ("du kommer att se" → "du ser")
- "göra skillnad" as a filler hook (calque of "make a difference")
- "ta en titt på" stacked; "spendera tid" (calque of "spend time", say "tillbringa")
- "boka upp" for "book" is fine colloquially; "checka ut" (look at) is an anglicism
- särskrivning: "billig flyg", "flyg biljett", "stor stads resa" (compounds are one word: flygbiljett, storstadsresa)
- English words where Swedish has a common one: "deals", "flights", "must-see", "hidden gem", "tips & tricks"
- Title Case in headings: Swedish capitalises only the first word
- English word order in subordinate clauses ("om du vill inte" → "om du inte vill")

## Fake hooks
"Har du någonsin undrat...", "Tänk om jag sa...", "Är du trött på...", "Letar du efter...?"

## ffly copy rules that bite in Swedish
- never "obegränsad" / "utan gräns"; never "garanti"/"garanterat" in a sentence with "billigast"/"lägst" (check-legal)
- never a word starting with "server" ("serverar" fails check-legal) or "databas" ("database" prefix)
- no "Google"; say "en flygsök" / "en flygsajt"
- write "du" (as every Swedish travel site does)

## Seen in drafts (one line each, newest last)
- "Där kommer X in" (That's where X comes in): "Det här gör X" (2026-11-03)
- "kostar samma sak som" (costs the same thing as): "kostar lika mycket som" (2026-11-03)
- "för det är vad den kostar", "låsa dig vid", "låter dig se", "Lås bara...": English calques; "eftersom det är precis vad den kostar dig", "binda dig till", "där du hinner se", "Spika" (2026-11-03)
- numerals for one to twelve in running text ("8 rutter", "5 nätter"): write them as words (2026-11-03)
- switching from "du" to "man" mid-article (2026-11-03)

## Patterns for slop-check.py (from the lists above, 2026-12-23)
- regex: \b(ultimat\w*|sömlös\w*|banbrytande|revolutionerande|holistisk\w*|synergi\w*|oumbärlig\w*|game changer)\b
- regex: \b(facilitera\w*|implementera\w*|nyttja\w*|spendera tid)\b
- regex: \b(i slutet av dagen|det är ingen hemlighet|låt oss vara ärliga|i den digitala tidsåldern|i dagens snabba värld)\b
- regex: \b(i den här artikeln kommer vi|den här guiden kommer att visa|oavsett om du är nybörjare)\b
- regex: \b(har du någonsin undrat|tänk om jag sa|är du trött på|letar du efter)\b
- regex: \b(obegränsa\w*|utan gräns|flyg biljett\w*|billig flyg|hidden gem|must-see|tips & tricks)\b
- regex: —
