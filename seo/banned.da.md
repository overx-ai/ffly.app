# Anti-slop patterns: dansk (da)

Loaded with `banned.md` for every `--lang da` article (Step 6). Created 2026-11-03. One line per new pattern; remove or rewrite, never soften.

## Hype words
ultimativ, den ultimative guide, sømløs, banebrydende, revolutionerende, kraftfuld (as filler), ubesværet, omfattende (as filler), holistisk, synergi, uundværlig, afgørende (stacked), helt essentiel, i verdensklasse, næste niveau, game changer, lås op for, tag din rejse til næste niveau, dyk ned i, verden af, landskabet (unless literal), rejse (unless literal travel), magisk, uforglemmelig, drømmerejse, skjulte perler

## Corporate verbs
optimere (unless technical), facilitere, implementere, strømline, udnytte (as filler), sikre (stacked), muliggøre (as filler), gøre brug af

## English calques and anglicisms
- "i slutningen af dagen" (at the end of the day)
- "det er ingen hemmelighed at", "lad os være ærlige", "uden videre"
- "i nutidens hektiske verden", "i den digitale tidsalder"
- "uanset om du er nybegynder eller ekspert"
- "i denne artikel vil vi", "denne guide vil vise dig"
- "vil" stacked for simple future where Danish uses present tense ("du vil se" → "du ser")
- "gøre en forskel" as a filler hook; "tage et kig på" stacked; "bruge tid på at" fine, "spendere tid" not
- "giver mening" (calque of "makes sense") at most once; prefer "er fornuftigt" / "kan betale sig"
- særskrivning: "fly billet", "stor by ferie" (compounds are one word: flybillet, storbyferie)
- English words where Danish has a common one: "deals", "flights", "must-see", "hidden gem", "tips & tricks"
- Title Case in headings: Danish capitalises only the first word
- English word order with "ikke" in subordinate clauses ("hvis du vil ikke" → "hvis du ikke vil")

## Fake hooks
"Har du nogensinde undret dig...", "Hvad hvis jeg fortalte dig...", "Er du træt af...", "Leder du efter...?"

## ffly copy rules that bite in Danish
- never "ubegrænset" / "uden grænse"; never "garanti"/"garanteret" in a sentence with "billigst"/"lavest" (check-legal)
- never a word starting with "server" ("serverer" fails check-legal) or "database"
- no "Google"; say "en flysøgemaskine"
- write "du" (as every Danish travel site does)

## Seen in drafts (one line each, newest last)
- "gode tider" means "fun times"; write "gode flytider" (keep "Bedste tider" only as the app's label) (2026-11-03)
- "X går forud for Y" (calque of "favours X over Y"): "foretrækker X frem for Y" (2026-11-03)
- "Jeg byggede ffly" (English simple past for a present result): "Jeg har bygget ffly" (2026-11-03)
- "formularerne vil have flyene", "klarer sig mod", "finde rundt" (for "orient yourself"): anthropomorphic or wrong-sense calques (2026-11-03)
- a run of conditional clauses opening with the verb ("Skal du / Søger du / Vil du / Gør du"): vary with plain statements (2026-11-03)

## Patterns for slop-check.py (from the lists above, 2026-12-23)
- regex: \b(ultimativ\w*|sømløs\w*|banebrydende|revolutionerende|ubesværet|holistisk\w*|synergi\w*|uundværlig\w*|game changer)\b
- regex: \b(facilitere\w*|strømline\w*|spendere\w*)\b
- regex: \b(i slutningen af dagen|det er ingen hemmelighed|lad os være ærlige|i den digitale tidsalder|i nutidens hektiske verden)\b
- regex: \b(i denne artikel vil vi|denne guide vil vise|uanset om du er nybegynder)\b
- regex: \b(har du nogensinde undret dig|hvad hvis jeg fortalte dig|er du træt af|leder du efter)\b
- regex: \b(ubegrænset\w*|uden grænse|fly billet\w*|hidden gem|must-see|tips & tricks)\b
- regex: —
