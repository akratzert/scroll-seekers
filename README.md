# Scroll Seekers

A browser game about remembering Scripture. You carry a lamp through a sealed library. Each door opens when you recall the line carved on it. The rooms, the lines, and the puzzles change every expedition. A seed lets you walk the same ruins again.

The in-game name is **Scroll Seekers**. The store title is **Scroll Seekers: Scripture Memory**. Scripture Memory is only the small line under the title, and the full name in the page title and the web app manifest.

Scroll Seekers is a static site. It has no account, no server, and no runtime AI. Progress stays in `localStorage` on the device. Older saves under the `lintel.*` keys are copied forward to `scrollseekers.*` and the old keys are left in place. The King James text, and the public-domain creeds and catechisms, are stored in JSON. They are never generated.

## Languages

The first launch follows the device language when it is one this build supports. On the web that is `navigator.languages`, then `navigator.language`. A future native wrapper can pass the same list into `detectLocale` in `src/i18n/detect.ts` (for example Capacitor `Device.getLanguageCode()`). If the language is missing or not supported yet, the game stays in English.

Supported tags: `en`, `es` (`es-MX`), `pt` (`pt-BR`), `tl` (and `fil`), `zh` / `zh-TW` / `zh-HK` / `zh-Hant` (Chinese Union Version, traditional), `zh-CN` / `zh-SG` / `zh-Hans` (the same 1919 text in simplified characters), `de`, `ru`, `fr`, `he` (and the old tag `iw`), `fa`, `ko`, `ja`. Hebrew and Persian set `dir="rtl"`.

Choosing a language in Options saves `scrollseekers.locale.v1`. That saved choice wins over detection until it is changed again. The picker shows each language in its own name.

To add a locale:

1. Add its code to `LOCALES` and `LOCALE_CHOICES` in `src/i18n/detect.ts`, and teach `localeFromTag` to recognize the tag.
2. Add a catalog in `src/i18n/catalogs/` with every key from the English catalog.
3. Add book names. Protestant book names for the current locales are generated into `src/i18n/book-names.json`. Spanish place names stay in `src/i18n/names.ts`.
4. Add a verse overlay in `src/data/texts/`. Each entry is keyed by the verse id already in the game, with `reference`, `book`, and `text`. Several corpora can sit behind one locale (canon, deuterocanon, creeds) in `src/i18n/present.ts`, so a later original-language mode can register another text without replacing these. Do not generate Scripture. Record the source and licence in the file.
5. A line with no overlay stays in English. The Charter Stones screen and the Hidden Archive say so.

Bible text is public domain, or, for Korean and Japanese, a text whose economic copyright has ended and which is stored unaltered:

- Spanish: Reina-Valera 1909, not the 1960 revision. The Hidden Archive uses Torres Amat. The Apostles’ Creed follows Ripalda; the Nicene Creed follows the traditional Spanish of the older missals. The Athanasian Creed and the catechisms stay in English.
- Portuguese: Almeida Revista e Corrigida, Lisbon, 1911 (`unigenito`, `aquelle`), not a later Almeida. The deuterocanon stays in English.
- Tagalog: Ang Dating Biblia, 1905.
- Chinese: Chinese Union Version, 1919, traditional and simplified.
- German: Luther 1912. This module has no Apocrypha, so the Hidden Archive stays in English.
- Russian: Synodal 1876, 66 books. The non-canonical books stay in English.
- French: Louis Segond 1910. The deuterocanon stays in English.
- Hebrew: Westminster Leningrad Codex for the Old Testament, and Delitzsch’s 1885 Hebrew New Testament (the edition named in the source file; a separate 1877 file was not found).
- Persian: the 1895 Old Version.
- Korean: 개역한글 (1961), attributed to the Korean Bible Society. The wording is not edited.
- Japanese: the unrevised 1955 口語訳 (`盲` at John 9:25, not the later `盲人`). The Meiji 文語訳 is not used.

The Lord’s Prayer and the Ten Commandments are Bible verses, so they use that locale’s Bible. Other Charter Stones stay in English until a public-domain text is lined up with the same line ids. Room descriptions are translated for Spanish. The buttons, doors, and screens are translated for every locale.

Hard Mode, in Options, is a second text on the same verse ids. Original languages use Scrivener’s 1894 Textus Receptus for the New Testament and the Westminster Leningrad Codex for the Old Testament. Latin uses the Clementine Vulgate, including the deuterocanon, with Clementine verse numbers where they differ from the King James. A public-domain machine text of Swete’s Septuagint was not found, so the Greek Hidden Archive is not bundled. Hard Mode is word for word. Hebrew lines stay right to left inside an English screen, and the translation remains a hint.

## Play

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317).

From the gatehouse, **Choose a road**.

- **The Long Road** walks the Bible in order. Ten regions — The Five Gates, Halls of the Kings, Gardens of the Scribes, The Great Watchtowers, The Twelve Lamps, The Four Porches, The Open Road, The Letter Cloister, The Shared Porch, and The Last Sky — hold all 66 books. Open a book and the run draws only from that book. When **Show Deuterocanonical books** is on, **The Hidden Archive** sits between the prophets and the Gospels.
- **The Shrines** are topical roads: The Open Gate (salvation), The Living Stone (Jesus Christ), The Olive Court (Israel), The High Name (God's character), Breath of the Lamps (the Holy Spirit), The Unseen Path (faith), The Quiet Court (prayer), The Given Gift (grace), The Washing Basin (sin and repentance), The First Morning (creation), The Far Shore (heaven, eternity, and the coming King), The Bonded Court (love), The Steady Lamp (courage and fear), The Scribe's Stair (wisdom), The Gathered Porch (the church), and The Lamp and the Path (Scripture). Deuterocanonical lines join a shrine only while that setting is on.
- **The Charter Stones** are creeds and catechisms. A door shows the question. You recall the answer. The stored words appear after you try.
- **Wander** uses every Bible verse you have left switched on and are allowed to play.
- **Options** lists verses by region and book, with shrine tags, search, and checkboxes, plus the charter lines. Select or clear a whole region, book, or shrine, or reset to the default (everything on). The choice is stored under `scrollseekers.selection.v1` (copied from `lintel.selection.v1` if that is all you have). A path whose verses are all off is marked unavailable. A path with only one or two verses still runs: the ruin is shortened, and the same verse can return behind a different kind of door.
- **Profile** keeps treasures and the scroll library. **Relic hall** keeps the lamps and seals earned by memorizing a line.
- Walk the map. Sealed doors open into the next room. The alcove is optional when the run is long enough. The sanctum is the last door.
- **Verse shelf** shows mastery per verse. It is shared by every road. **Practice from memory** is a recall drill outside a run.

A seed such as `olive-lamp` rebuilds the same ruins when the verse pool (the path, plus Options) and your mastery record match. Mastery changes which verses are likely and how hard each door is.

Other commands:

```bash
npm test          # scoring and expedition tests
npm run build     # static site in dist/
npm run preview   # serve that site on port 4317
```

## How a run is built

One seed drives a small random generator (`src/game/rng.ts`, mulberry32). It picks:

- a floor plan from a few hand-drawn maps (a shorter plan when only a few verses remain)
- which verses you left switched on in Options, limited to the book or shrine you chose
- room names, descriptions, and door inscriptions from the content pack
- which verse is on which door, weighted so weaker verses appear more often
- a puzzle type from that verse’s mastery
- a boss of one or two verses you met on the main path

Puzzle types, from gentler to harder:

1. **Word lock** — tap or drag the verse’s own words into order. Only shorter verses use this.
2. **Fill the gaps** — missing words. More words hide as mastery grows. A gap accepts the King James word, its modern or archaic twin (`thee` / `you`, `believeth` / `believes`), a close typo, or a small synonym (`everlasting` / `eternal`).
3. **First-letter cipher** — initials on the stone, and you type the verse. Judged by meaning.
4. **Reference match** — pair sayings with their references.
5. **Sanctum** — type a verse, or two, from memory. Judged by meaning.

A verse you have already opened can come back as a **cracked door** to repair. That is the review. Mastery lives under `scrollseekers.progress.v1`.

## The Charter Stones

Public-domain texts only. Each answer was copied, then checked so the exact stored line still scores as perfect.

| Road | What it is | Count |
| --- | --- | --- |
| The Old Shore | Apostles' Creed, 1662 Book of Common Prayer | lines, plus the whole creed at the sanctum |
| The Council Stone | Nicene Creed, 1662, including "and the Son" | lines, plus the whole creed |
| The Long Tablet | Athanasian Creed, 1662, from "Whosoever will be saved" | lines, plus that opening portion |
| The Assembly Questions | Westminster Shorter Catechism | 107 questions |
| The Three Comforts | Heidelberg Catechism, traditional "thy only comfort" English | 129 questions, in misery, deliverance, and gratitude |
| The River Questions | Keach's Catechism (the Baptist Catechism) | 118 questions |
| The Prayer on the Stone | The Lord's Prayer, KJV Matthew 6:9–13 | the verses, then the whole prayer |
| The Ten Words | The Ten Commandments, KJV Exodus 20:2–17 | first table and second table |

Proof-text citations are left off the line you memorize. The sentences themselves are not paraphrased. Creed spelling follows the 1662 wording after a mechanical cleanup of manuscript u/v, i/j, ligatures, and the scribal mark in Communion. Sources are named on each JSON pack in `src/data/charter/`. Rebuild with `python3 scripts/build-extras.py` only if those source files are on the machine.

The New City Catechism is copyrighted and is not included. A licensed pack could be added later in the same JSON shape.

## Relics

A hard door is a first-letter recall, an answer door, the sanctum, or practice. A clean success is meaning or perfect, with no hint peeked. The same expedition on the same day counts once. Three such occasions, or one occasion after mastery is already high (`AWARD_CONFIG` in `src/game/awards.ts`), puts a lamp or a seal in the Relic hall: `Lamp of John 3:16`, `Seal of Westminster Shorter Catechism 1`. Two missed reviews on a cracked door dim it. The next clean recall lights it again. It is not deleted. Opening every line in a book, region, shrine, or catechism section sets a road seal. Small badges mark the first line, 10, 50, and 100 lines, and streaks of 3 and 7 days.

## Treasures

Treasures are separate from relics. They are biblical objects found in alcoves, after a clean door, on a boss, or when a streak lengthens. Commons stack. The Pearl of Great Price, the almond blossom, the Jordan stone, and the jar of manna can be found only once, and they are pictures, not claims to own a real relic. Quotes are King James lines copied from the public-domain corpus. Weights live in `TREASURE_WEIGHTS`.

## Archaeology scrolls

Field notes are rare: about one new scroll every `SCROLL_DROP_CONFIG.averageRunsPerScroll` expeditions (default 3, inside the range of every 2–4 runs). The note is placed in an alcove or behind a door. If that spot is skipped, a finished sanctum still holds it, so a completed run does not lose a scroll that was seeded for it. Each scroll is found once. The library is every JSON file in `src/data/scrolls/`. Add a pack by dropping another file there; no code change is required. Notes are short, conservative, and each one names a museum or edition in `sources`. Disputed points, including Jericho's date and the James ossuary inscription, are described as disputed. Claimed discoveries of Noah's ark or the ark of the covenant are not in the library.

## Full expedition

The Book of John is free. Other books, every shrine, the Charter Stones, the Hidden Archive, and the rest of the treasures and scrolls are the full expedition. A locked path says "Unlock the full expedition" and is different from a path with no verses selected.

This browser build stores a preview flag (`scrollseekers.entitlement.v1`, source `web-preview`). It does not charge anyone. Restore purchases reads that flag. A shipped app can replace `createWebPreviewEntitlement` in `src/game/entitlement.ts` with RevenueCat or a Capacitor plugin for the non-consumable product `scroll_seekers_full_version`. A suggested application id is `com.<owner>.scrollseekers`.

## The Hidden Archive

Deuterocanonical books (Catholic/Orthodox canon) are off until Options → **Show Deuterocanonical books**. The region is The Hidden Archive: Tobit, Judith, Wisdom of Solomon, Sirach (Ecclesiasticus), Baruch including the Letter of Jeremiah, 1 and 2 Maccabees, the Additions to Esther, the Song of the Three, Susanna, and Bel and the Dragon. About three to five King James Apocrypha verses per book, copied and checked, not generated. They are part of the full expedition. Shrine tags on those verses appear only while the setting is on.

## Scoring

Typed answers (first-letter doors, the sanctum, and practice) go through `MeaningJudge` in `src/scoring/score.ts`. The shipped judge is `rule-v1`. A future embedding or reviewed-model judge can implement the same interface and be swapped in without changing the doors.

The judge does not ask an AI anything at runtime.

**Normalize first.** Lowercase, strip punctuation, collapse spaces. Expand contractions (`don't` → `do not`, `can't` → `cannot`, `won't` → `will not`, and the usual others). Map archaic forms: thou / thee / ye → you, thy / thine → your, art → are, hast → have, hath → has, doth → does, shalt → shall, wilt → will, saith → says, unto → to. Verb endings follow: loveth → loves, believeth → believes, strengtheneth → strengthens. After that, “Thou art” and “You are” are the same words.

**Key ideas do the real work.** Every verse in the pack lists the ideas that must survive a paraphrase, each with a weight, a required flag, and phrases of acceptable words (order does not matter). Matching is synonym-aware and typo-tolerant. Filler words barely count. A light wording-closeness score is shown as a secondary detail. It does not open the door by itself.

**Reversals fail.** If a verse says “shall not perish” and the answer says “shall perish”, that idea is marked reversed and the tier is **Not yet**, even when the other ideas are present. The same happens for “God hated the world” against “God loved the world.”

**Tiers**

| Tier | Meaning | Door |
| --- | --- | --- |
| Word for word | Essentially the King James line after normalization, allowing about one slipped word | Opens, and awards a pure seal |
| The meaning holds | Every required idea is present, and none are reversed | Opens |
| Almost | At least one idea landed, but a required idea is missing | Stays shut. The missing idea is named. |
| Not yet | Too little of the verse, or an idea was reversed | Stays shut |

Thresholds live in `DEFAULT_SCORE_CONFIG` (`src/scoring/types.ts`): an almost needs either one missing idea or a meaning score of at least `0.4`. Perfect needs token similarity of about `0.96`, or a single token edit on an otherwise exact line. After every attempt the exact King James text is shown, so the old wording stays in the room.

Word-order and fill-the-gap doors are puzzles of the carving, not free paraphrases. Getting the carving right on the first try, before you uncover it, is what earns the pure seal there.

## Verse packs

The library is the King James Version. The first 31 verses live in `src/data/verses.json` (checked against bible-api.com and the public-domain corpus at [thiagobodruk/bible](https://github.com/thiagobodruk/bible)). The rest are section packs in `src/data/canon/`, copied from that same corpus by `scripts/build-canon.py`. Citations use the traditional short names (`Psalm`, not `Psalms`). Every verse carries `bookId`, `book`, `section`, and `topics`. The atlas of names is `src/data/atlas.json`.

`npm test` checks that all 66 books and all 16 shrines meet their minimums, and that every stored line still scores as a perfect recall of itself.

To add a pack at build time, import the JSON in `src/data/packs.ts` and merge it in `mergeVerses`. To add one on a static host without rebuilding, place `public/packs/verses.json`. It is fetched when the app loads. A verse id that already exists replaces the built-in entry, so a correction can override. Invalid JSON is ignored and a short note appears on the title screen.

```json
{
  "id": "my-pack",
  "name": "Awana sample",
  "translation": "KJV",
  "source": "King James Version, public domain. Copied from a named edition on a named date. Do not generate verse text.",
  "verses": [
    {
      "id": "psalm-56-3-pack",
      "reference": "Psalm 56:3",
      "bookId": "psalm",
      "book": "Psalm",
      "section": "wisdom",
      "topics": ["courage", "faith"],
      "text": "What time I am afraid, I will trust in thee.",
      "clues": [
        "Fear shows up, and trust answers it."
      ],
      "ideas": [
        {
          "id": "afraid",
          "label": "When I am afraid",
          "weight": 1,
          "required": true,
          "phrases": [["afraid"], ["scared"], ["fear"]]
        },
        {
          "id": "trust",
          "label": "I will trust in you",
          "weight": 1.2,
          "required": true,
          "phrases": [["trust", "you"], ["trust", "god"]]
        }
      ]
    }
  ]
}
```

Author key ideas with care. A phrase is a list of content words; all of them must appear, in any order. `sequence` plus `notBetween` is for lines where order matters (`the Word was God` versus `the Word was with God`). `unnegatedStems` marks an idea whose meaning **is** a negation: if the stem shows up with no nearby “not”, the idea is reversed. `negatedStems` marks a positive idea that a nearby “not” would flip. `contradictPhrases` catches clear opposites such as “hated the world.” Weights are relative. `required: true` means the door will not open without that idea.

Clues should point at the verse without quoting it. They are part of the verse pack so a new pack carries its own riddles.

Copy verse text from a King James source. Do not paraphrase it into the `text` field. Modern wording belongs in the idea phrases, where it helps the scorer recognize a faithful answer.

## Content packs

Flavor text is `src/data/content.json`: room names, description templates, materials, lights, details, inscriptions, quest intros, and lines for cracked doors and each puzzle type. Templates may include `{material}`, `{light}`, and `{detail}`.

Drop `public/packs/content.json` to merge more lines into the built-in pack. Same shape as `src/data/content.json`. Every list needs at least one string. An example of the fields is that file itself.

## Tests worth keeping

`npm test` covers:

- Thou art / You are, contractions, and archaic endings
- an exact King James line (perfect) for every starter verse
- a faithful paraphrase (door opens, not marked perfect)
- a missing key idea (almost, door stays shut)
- a negation flip and a hatred flip (not yet)
- typos
- a clearly wrong answer
- the same seed rebuilding the same expedition, and a different seed changing it

## Suggested next steps

- **PWA and app stores.** `public/manifest.webmanifest` is a start. Add a service worker, maskable PNG icons, and then wrap the static build with something like Capacitor or a Trusted Web Activity. Keep the game offline-first so a family can use it without an account.
- **Store purchase.** Replace the web preview in `src/game/entitlement.ts` with a non-consumable `scroll_seekers_full_version`. Keep John free.
- **Licensed catechisms.** The New City Catechism can be a pack if the rights are cleared. Do not ship its text without that.
- **Reviewed AI content packs.** A model can draft room descriptions, clues, and key-idea phrases into this JSON. A person should check them before they ship. Do not let a model write the verse `text`.
- **Optional AI meaning judge.** Implement `MeaningJudge` with embeddings or a small model for paraphrases the phrase lists miss. Keep `rule-v1` as the offline default, and show the King James line either way. Review the judge against the unit tests in `src/scoring/score.test.ts` before you trust it with a door.
- **Spaced repetition.** Mastery is a simple weight today. A real scheduler (intervals, lapses, a due date) can replace `verseWeight` without changing the doors.
