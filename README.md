# Lintel

A browser game about remembering Scripture. You carry a lamp through a sealed library. Each door opens when you recall the verse carved on it. The rooms, the verses, and the puzzles change every expedition. A seed lets you walk the same ruins again.

Lintel is a static site. It has no account, no server, and no runtime AI. Progress stays in `localStorage` on the device. The King James text is public domain in the United States and is stored in JSON. It is never generated.

## Play

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317).

From the gatehouse, **Choose a road**.

- **The Long Road** walks the Bible in order. Ten regions — The Five Gates, Halls of the Kings, Gardens of the Scribes, The Great Watchtowers, The Twelve Lamps, The Four Porches, The Open Road, The Letter Cloister, The Shared Porch, and The Last Sky — hold all 66 books. Open a book and the run draws only from that book.
- **The Shrines** are topical roads: The Open Gate (salvation), The Living Stone (Jesus Christ), The Olive Court (Israel), The High Name (God's character), Breath of the Lamps (the Holy Spirit), The Unseen Path (faith), The Quiet Court (prayer), The Given Gift (grace), The Washing Basin (sin and repentance), The First Morning (creation), The Far Shore (heaven, eternity, and the coming King), The Bonded Court (love), The Steady Lamp (courage and fear), The Scribe's Stair (wisdom), The Gathered Porch (the church), and The Lamp and the Path (Scripture).
- **Wander the whole library** uses every verse you have left switched on.
- **Options** lists every verse by region and book, with shrine tags, search, and checkboxes. Select or clear a whole region, book, or shrine, or reset to the default (everything on). The choice is stored in `localStorage` under `lintel.selection.v1`. A path whose verses are all off is locked and cannot be started. A path with only one or two verses still runs: the ruin is shortened, and the same verse can return behind a different kind of door.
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

A verse you have already opened can come back as a **cracked door** to repair. That is the review. Mastery lives in `localStorage` under `lintel.progress.v1`.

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
- **Paid verse packs.** The JSON shape is the product: Awana books, a catechism, a psalm a month. Sell the pack file. The app only needs to load it. Keep the King James text (or the licensed translation, if you leave the KJV) verified by a person.
- **Reviewed AI content packs.** A model can draft room descriptions, clues, and key-idea phrases into this JSON. A person should check them before they ship. Do not let a model write the verse `text`.
- **Optional AI meaning judge.** Implement `MeaningJudge` with embeddings or a small model for paraphrases the phrase lists miss. Keep `rule-v1` as the offline default, and show the King James line either way. Review the judge against the unit tests in `src/scoring/score.test.ts` before you trust it with a door.
- **Spaced repetition.** Mastery is a simple weight today. A real scheduler (intervals, lapses, a due date) can replace `verseWeight` without changing the doors.
