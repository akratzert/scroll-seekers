#!/usr/bin/env python3
"""Build charter, deuterocanon, and treasure JSON from checked public-domain sources.

Verse and catechism wording is copied. Key-idea phrases are content words taken
from that copied text so an exact recall still scores as perfect. Clues and
historical notes are original.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_CHARTER = ROOT / "src" / "data" / "charter"
KJV_PATH = Path("/tmp/kjv/en_kjv.json")

STOP = {
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "that",
    "this", "it", "as", "by", "at", "from", "into", "but", "is", "am", "are", "was",
    "were", "be", "been", "i", "me", "my", "you", "your", "he", "him", "his", "she",
    "her", "we", "our", "they", "them", "their", "who", "whom", "which", "shall",
    "will", "would", "should", "may", "might", "do", "does", "did", "have", "has",
    "had", "so", "if", "than", "then", "there", "upon", "let", "us", "not", "no",
    "nor", "any", "all", "its", "also", "such", "only", "own", "what", "when",
}


def drop_data_mw(raw: str) -> str:
    """Wikisource puts raw '>' inside data-mw JSON, which breaks a naive tag strip."""
    out: list[str] = []
    cursor = 0
    token = "data-mw='"
    while True:
        start = raw.find(token, cursor)
        if start < 0:
            out.append(raw[cursor:])
            break
        out.append(raw[cursor:start])
        end = raw.find("'", start + len(token))
        if end < 0:
            break
        cursor = end + 1
    return "".join(out)


def strip_tags(raw: str) -> str:
    raw = drop_data_mw(raw)
    text = re.sub(r"(?is)<script[\s\S]*?</script>", " ", raw)
    text = re.sub(r"(?is)<style[\s\S]*?</style>", " ", text)
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"(?i)</p>", "\n", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = text.replace("\u00a0", " ").replace("\u200b", "").replace("ﬁ", "fi").replace("ﬂ", "fl")
    text = text.replace("m\u0304", "mm")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return text.strip()


def collapse(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def content_words(text: str) -> list[str]:
    plain = text.lower().replace("'", " ")
    plain = re.sub(r"[^a-z0-9\s]", " ", plain)
    return [word for word in plain.split() if word not in STOP and len(word) > 2]


def ideas_for(text: str, prefix: str) -> list[dict]:
    words = content_words(text)
    if not words:
        words = [word for word in re.findall(r"[A-Za-z']+", text.lower()) if word][:4]
    chunks: list[list[str]] = []
    size = 4 if len(words) >= 8 else 3
    step = size
    for start in range(0, min(len(words), size * 3), step):
        chunk = words[start : start + size]
        if len(chunk) >= 2:
            chunks.append(chunk)
        if len(chunks) == 3:
            break
    if not chunks:
        chunks = [words[:3] or ["amen"]]
    built = []
    for index, chunk in enumerate(chunks, start=1):
        label = " ".join(word.capitalize() for word in chunk)
        built.append(
            {
                "id": f"{prefix}-{index}",
                "label": label[:80],
                "weight": 1,
                "required": True,
                "phrases": [chunk],
            }
        )
    return built


def item(
    *,
    id: str,
    reference: str,
    text: str,
    book_id: str,
    book: str,
    section: str,
    topics: list[str],
    prompt: str,
    clues: list[str],
    portion: bool = False,
    collection: str = "charter",
) -> dict:
    return {
        "id": id,
        "reference": reference,
        "text": collapse(text),
        "clues": clues,
        "ideas": ideas_for(text, id),
        "bookId": book_id,
        "book": book,
        "section": section,
        "topics": topics,
        "prompt": prompt,
        "portion": portion,
        "collection": collection,
    }


def pack(pack_id: str, name: str, source: str, verses: list[dict]) -> dict:
    return {
        "id": pack_id,
        "name": name,
        "translation": "public-domain",
        "source": source,
        "verses": verses,
    }


def write_pack(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def clean_answer(raw: str) -> str:
    text = raw.replace("<p>", "\n").replace("<br>", "\n").replace("<br/>", "\n")
    text = strip_tags(text)
    text = re.sub(r"\[[a-z0-9]\]", "", text, flags=re.I)
    text = re.sub(r"\([a-z]\)", "", text)
    text = re.sub(r"\([^)]*\d[^)]*\)", "", text, flags=re.S)
    kept = []
    for line in text.splitlines():
        line = collapse(line)
        if not line:
            continue
        long_words = re.findall(r"[A-Za-z']{4,}", line)
        if re.search(r"\d+:\d+", line) and len(long_words) < 8:
            continue
        kept.append(line)
    return collapse(" ".join(kept))


def parse_wsc(path: Path) -> list[tuple[int, str, str]]:
    raw = path.read_text(encoding="utf-8", errors="replace")
    pairs = re.findall(
        r"Q\.\s*(\d+)\.\s*(.*?)</p>\s*<p[^>]*>[\s\S]*?A\.\s*(.*?)</p>",
        raw,
        flags=re.I,
    )
    found: dict[int, tuple[str, str]] = {}
    for number, question, answer in pairs:
        found[int(number)] = (collapse(strip_tags(question)), clean_answer(answer))
    missing = [n for n in range(1, 108) if n not in found]
    if missing:
        raise SystemExit(f"WSC missing {missing}")
    return [(n, found[n][0], found[n][1]) for n in range(1, 108)]


def parse_keach(path: Path) -> list[tuple[int, str, str]]:
    raw = path.read_text(encoding="utf-8", errors="replace")
    blocks = re.findall(r'<p class="main_body">(.*?)</p>', raw, flags=re.S)
    found: dict[int, tuple[str, str]] = {}
    pending: tuple[int, str] | None = None
    for block in blocks:
        match = re.search(r"Q\.\s*(\d+)\.\s*(.*?)\s*(?:<br>\s*)?A\.\s*(.*)", block, flags=re.S | re.I)
        if match:
            number = int(match.group(1))
            found[number] = (collapse(strip_tags(match.group(2))), clean_answer(match.group(3)))
            pending = None
            continue
        question_only = re.search(r"Q\.\s*(\d+)\.\s*(.*)", block, flags=re.S | re.I)
        answer_only = re.search(r"A\.\s*(.*)", block, flags=re.S | re.I)
        if question_only and not answer_only:
            pending = (int(question_only.group(1)), collapse(strip_tags(question_only.group(2))))
            continue
        if answer_only and pending and "Q." not in block:
            found[pending[0]] = (pending[1], clean_answer(answer_only.group(1)))
            pending = None
    if 1 not in found or len(found) < 100:
        raise SystemExit(f"Keach parsed {len(found)} questions")
    return [(n, found[n][0], found[n][1]) for n in sorted(found)]


def parse_heidelberg(path: Path) -> list[tuple[int, str, str]]:
    raw = path.read_text(encoding="utf-8", errors="replace").replace("Question 1.", "Q. 1.")
    parts = re.split(r"<b>\s*Q\.\s*(\d+)\.\s*</b>", raw)
    found: dict[int, tuple[str, str]] = {}
    for index in range(1, len(parts), 2):
        number = int(parts[index])
        body = re.split(r"<h[124]|<hr", parts[index + 1], maxsplit=1)[0]
        split = re.split(r"<b>\s*(?:A\.|Answer\.)\s*</b>", body, maxsplit=1)
        if len(split) != 2:
            continue
        found[number] = (collapse(strip_tags(split[0])), clean_answer(split[1]))
    missing = [n for n in range(1, 130) if n not in found]
    if missing:
        raise SystemExit(f"Heidelberg missing {missing}")
    return [(n, found[n][0], found[n][1]) for n in range(1, 130)]


WORD_MAP = {
    "iesus": "Jesus",
    "beleeve": "believe",
    "vnder": "under",
    "vndefiled": "undefiled",
    "vncreate": "uncreate",
    "vncreated": "uncreated",
    "vnity": "unity",
    "churche": "Church",
    "virgine": "Virgin",
    "againe": "again",
    "quicke": "quick",
    "downe": "down",
    "looke": "look",
    "iudge": "judge",
    "vs": "us",
    "soule": "soul",
    "humane": "human",
    "twoe": "two",
    "takeing": "taking",
    "evill": "evil",
    "lesse": "less",
    "equall": "equal",
    "onely": "only",
    "alwayes": "always",
    "keepe": "keep",
    "coeternall": "coeternal",
    "eternall": "eternal",
    "himselfe": "himself",
    "almightyes": "Almighties",
    "thinke": "think",
    "confesse": "confess",
    "borne": "born",
    "inferiour": "inferior",
    "coequall": "coequal",
}


def normalize_1662(text: str) -> str:
    text = strip_tags(text)
    text = text.replace("Com̄union", "Communion").replace("Comm̄union", "Communion")
    text = text.replace("m\u0304", "mm")

    def swap(match: re.Match[str]) -> str:
        word = match.group(0)
        mapped = WORD_MAP.get(word.lower())
        if word == "J":
            return "I"
        if not mapped or mapped == word.lower():
            return word
        if word[:1].isupper():
            return mapped[:1].upper() + mapped[1:]
        return mapped

    text = re.sub(r"[A-Za-z']+", swap, text)
    text = re.sub(r"\bholy ghost\b", "Holy Ghost", text, flags=re.I)
    text = re.sub(r"\bvirgin mary\b", "Virgin Mary", text, flags=re.I)
    text = text.replace("less then", "less than")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_creed(path: Path, start: str, end: str) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    plain = strip_tags(raw)
    begin = plain.lower().find(start.lower())
    if begin < 0:
        raise SystemExit(f"{start!r} not in {path}")
    finish = plain.find(end, begin)
    if finish < 0:
        raise SystemExit(f"{end!r} not after {start!r} in {path}")
    return normalize_1662(plain[begin : finish + len(end)])


def clauses(text: str) -> list[str]:
    parts = re.split(r"(?<=[:;.])\s+", text)
    merged: list[str] = []
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if merged and len(part.split()) < 4:
            merged[-1] = f"{merged[-1]} {part}"
        else:
            merged.append(part)
    return merged


def creed_items(creed_id: str, book: str, section: str, text: str, work: str) -> list[dict]:
    lines = clauses(text)
    verses = []
    previous = ""
    for index, line in enumerate(lines, start=1):
        if index == 1:
            prompt = f"How does the {work} begin?"
        else:
            tail = " ".join(previous.split()[-6:])
            prompt = f"In the {work}, what line follows “{tail}”?"
        verses.append(
            item(
                id=f"charter-{creed_id}-{index}",
                reference=f"{work} · {index}",
                text=line,
                book_id=creed_id,
                book=book,
                section=section,
                topics=["charter"],
                prompt=prompt,
                clues=[f"A memorizable line of the {work}."],
            )
        )
        previous = line
    verses.append(
        item(
            id=f"charter-{creed_id}-portion",
            reference=work,
            text=text,
            book_id=creed_id,
            book=book,
            section=section,
            topics=["charter"],
            prompt=f"Recite the {work}.",
            clues=[f"The whole {work}, as one portion."],
            portion=True,
        )
    )
    return verses


def qa_items(
    prefix: str,
    book_id: str,
    book: str,
    rows: list[tuple[int, str, str]],
    section_for,
) -> list[dict]:
    verses = []
    for number, question, answer in rows:
        if not question or not answer:
            raise SystemExit(f"Empty {prefix} {number}")
        section = section_for(number)
        verses.append(
            item(
                id=f"charter-{prefix}-{number}",
                reference=f"{book} {number}",
                text=answer,
                book_id=book_id,
                book=book,
                section=section,
                topics=["charter"],
                prompt=question,
                clues=["The question is cut into the lintel. Recall the answer."],
            )
        )
    # The clue says lintel as the stone, which is fine, but the brand is Scroll Seekers.
    # Keep the architectural word out of catechism clues.
    for verse in verses:
        verse["clues"] = ["The question is cut above the door. Recall the answer."]
    return verses


def chunk_name(start: int, end: int) -> str:
    return f"Questions {start}–{end}"


def load_kjv() -> dict[str, list[list[str]]]:
    books = json.loads(KJV_PATH.read_text(encoding="utf-8"))
    return {book["abbrev"]: book["chapters"] for book in books}


def kjv_verse(library: dict[str, list[list[str]]], abbrev: str, chapter: int, verse: int) -> str:
    try:
        return library[abbrev][chapter - 1][verse - 1]
    except (KeyError, IndexError) as error:
        raise SystemExit(f"Missing KJV {abbrev} {chapter}:{verse}") from error


def scripture_items(library: dict[str, list[list[str]]]) -> tuple[list[dict], list[dict]]:
    prayer = []
    texts = []
    for verse_no in range(9, 14):
        text = kjv_verse(library, "mt", 6, verse_no)
        texts.append(text)
        prayer.append(
            item(
                id=f"charter-prayer-{verse_no}",
                reference=f"Matthew 6:{verse_no}",
                text=text,
                book_id="lords-prayer",
                book="The Lord's Prayer",
                section="prayer-lines",
                topics=["charter"],
                prompt=f"Speak Matthew 6:{verse_no}, from the Lord's Prayer.",
                clues=["A line of the prayer Jesus taught, in the King James wording."],
                collection="charter",
            )
        )
    prayer.append(
        item(
            id="charter-prayer-portion",
            reference="Matthew 6:9–13",
            text=" ".join(texts),
            book_id="lords-prayer",
            book="The Lord's Prayer",
            section="prayer-lines",
            topics=["charter"],
            prompt="Recite the Lord's Prayer, Matthew 6:9–13.",
            clues=["The whole prayer, as one portion."],
            portion=True,
        )
    )
    commands = []
    for verse_no in range(2, 18):
        text = kjv_verse(library, "ex", 20, verse_no)
        section = "commands-first" if verse_no <= 11 else "commands-second"
        commands.append(
            item(
                id=f"charter-command-{verse_no}",
                reference=f"Exodus 20:{verse_no}",
                text=text,
                book_id="ten-words",
                book="The Ten Commandments",
                section=section,
                topics=["charter"],
                prompt=f"Speak Exodus 20:{verse_no}.",
                clues=["One of the Ten Words, in the King James wording."],
            )
        )
    return prayer, commands


def build_charter() -> None:
    wsc = parse_wsc(Path("/tmp/wsc-wiki.html"))
    heidelberg = parse_heidelberg(Path("/tmp/hc-ccel.html"))
    keach = parse_keach(Path("/tmp/keach.html"))
    if "glorify God" not in wsc[0][2]:
        raise SystemExit(f"Unexpected WSC 1: {wsc[0]}")
    if "only comfort" not in heidelberg[0][1].lower() or "faithful Saviour" not in heidelberg[0][2]:
        raise SystemExit(f"Unexpected Heidelberg 1: {heidelberg[0]}")
    if "first and best" not in keach[0][2]:
        raise SystemExit(f"Unexpected Keach 1: {keach[0]}")

    apostles = extract_creed(
        Path("/tmp/bcp-mp.html"),
        "I believe in God, the Father Almighty",
        "Amen.",
    )
    nicene = extract_creed(
        Path("/tmp/bcp-com.html"),
        "I beleeve in one God",
        "Amen.",
    )
    athan = extract_creed(
        Path("/tmp/athan-bcp.html"),
        "Whosoever will be saved",
        "cannot be saved.",
    )
    for label, text, needle in (
        ("Apostles", apostles, "Pontius Pilate"),
        ("Nicene", nicene, "Pontius Pilate"),
        ("Athanasian", athan, "Catholick"),
    ):
        if needle not in text or "Iesus" in text or "vnder" in text:
            raise SystemExit(f"{label} orthography check failed:\n{text[:500]}")
    if "and the Son" not in nicene and "and the Son" not in nicene.replace("And", "and"):
        if "the Son" not in nicene:
            raise SystemExit(nicene)

    library = load_kjv()
    prayer, commands = scripture_items(library)

    def wsc_section(number: int) -> str:
        start = ((number - 1) // 10) * 10 + 1
        end = min(start + 9, 107)
        return f"wsc-{start:03d}"

    def keach_section(number: int) -> str:
        start = ((number - 1) // 10) * 10 + 1
        return f"keach-{start:03d}"

    def hc_section(number: int) -> str:
        if number <= 11:
            return "hc-misery"
        if number <= 85:
            return "hc-deliverance"
        return "hc-gratitude"

    sources = {
        "apostles": "Apostles' Creed from the 1662 Book of Common Prayer, transcribed on Wikisource from the 1892 manuscript edition of Morning Prayer. Manuscript u/v and i/j, ligatures, and the scribal mark in Communion are printed in the traditional form. Wording is not paraphrased. This is not the 1979 prayer book.",
        "nicene": "Nicene Creed from the 1662 Book of Common Prayer, transcribed on Wikisource from the 1892 manuscript edition of Holy Communion, including the Filioque ('and the Son'). Same orthographic normalization as the Apostles' Creed. Wording is not paraphrased.",
        "athanasian": "Athanasian Creed from the 1662 Book of Common Prayer, transcribed on Wikisource from the 1892 manuscript edition (The Creed of St Athanasius), from 'Whosoever will be saved' through 'he cannot be saved.' Same orthographic normalization. Wording is not paraphrased.",
        "wsc": "Westminster Shorter Catechism, public domain. Answers copied from the Wikisource transcription. Bracketed proof letters are omitted from the line to memorize; the sentences of the answer are not paraphrased.",
        "heidelberg": "Heidelberg Catechism in the traditional public-domain English ('thy only comfort'), copied from the Christian Classics Ethereal Library text (ccel.org/creeds/heidelberg-cat.html), not the modern CRC/RCA wording. Inline proof letters and trailing scripture-reference lines are omitted from the line to memorize.",
        "keach": "Keach's Catechism (the Baptist Catechism), public domain. Copied from the historical text as printed on reformedreader.org. A website copyright notice covers the site, not this 17th-century catechism. Parenthetical proof citations are omitted from the line to memorize.",
        "prayer": "The Lord's Prayer, King James Version, Matthew 6:9–13, copied from the public-domain KJV corpus (thiagobodruk/bible). Wording is stored, not generated.",
        "commands": "The Ten Commandments, King James Version, Exodus 20:2–17, copied from the public-domain KJV corpus (thiagobodruk/bible). Wording is stored, not generated.",
    }
    write_pack(OUT_CHARTER / "apostles.json", pack("apostles", "The Old Shore", sources["apostles"], creed_items("apostles", "Apostles' Creed", "apostles-lines", apostles, "Apostles' Creed")))
    write_pack(OUT_CHARTER / "nicene.json", pack("nicene", "The Council Stone", sources["nicene"], creed_items("nicene", "Nicene Creed", "nicene-lines", nicene, "Nicene Creed")))
    write_pack(OUT_CHARTER / "athanasian.json", pack("athanasian", "The Long Tablet", sources["athanasian"], creed_items("athanasian", "Athanasian Creed", "athan-lines", athan, "Athanasian Creed")))
    write_pack(
        OUT_CHARTER / "wsc.json",
        pack("wsc", "The Assembly Questions", sources["wsc"], qa_items("wsc", "wsc", "Westminster Shorter Catechism", wsc, wsc_section)),
    )
    write_pack(
        OUT_CHARTER / "heidelberg.json",
        pack("heidelberg", "The Three Comforts", sources["heidelberg"], qa_items("hc", "heidelberg", "Heidelberg Catechism", heidelberg, hc_section)),
    )
    write_pack(
        OUT_CHARTER / "keach.json",
        pack("keach", "The River Questions", sources["keach"], qa_items("keach", "keach", "Keach's Catechism", keach, keach_section)),
    )
    write_pack(OUT_CHARTER / "prayer.json", pack("lords-prayer", "The Prayer on the Stone", sources["prayer"], prayer))
    write_pack(OUT_CHARTER / "commands.json", pack("ten-words", "The Ten Words", sources["commands"], commands))

    def blocks(prefix: str, total: int, size: int = 10) -> list[dict]:
        sections = []
        start = 1
        while start <= total:
            end = min(start + size - 1, total)
            sections.append({"id": f"{prefix}-{start:03d}", "name": chunk_name(start, end), "blurb": f"{chunk_name(start, end)}."})
            start = end + 1
        return sections

    atlas = {
        "mode": {
            "id": "charter",
            "name": "The Charter Stones",
            "kicker": "Creeds and catechisms",
            "blurb": "Creeds and catechisms cut into standing stones. Each door asks the question. You answer from memory, and the stored words are shown after you try.",
        },
        "documents": [
            {"id": "apostles", "name": "The Old Shore", "work": "Apostles' Creed", "blurb": "The baptismal creed in the English of the 1662 prayer book.", "sections": [{"id": "apostles-lines", "name": "The creed", "blurb": "Line by line, then the whole creed at the sanctum."}]},
            {"id": "nicene", "name": "The Council Stone", "work": "Nicene Creed", "blurb": "The creed of the councils, with the words 'and the Son.'", "sections": [{"id": "nicene-lines", "name": "The creed", "blurb": "Line by line, then the whole creed at the sanctum."}]},
            {"id": "athanasian", "name": "The Long Tablet", "work": "Athanasian Creed", "blurb": "A long creed, kept whole. Walk it in lines. The sanctum asks for the opening through the warning.", "sections": [{"id": "athan-lines", "name": "The tablet", "blurb": "Clauses of the Athanasian Creed."}]},
            {"id": "wsc", "name": "The Assembly Questions", "work": "Westminster Shorter Catechism", "blurb": "All 107 questions and answers.", "sections": blocks("wsc", 107)},
            {
                "id": "heidelberg",
                "name": "The Three Comforts",
                "work": "Heidelberg Catechism",
                "blurb": "Misery, deliverance, and gratitude. The traditional 'thy only comfort' English.",
                "sections": [
                    {"id": "hc-misery", "name": "Misery", "blurb": "Questions 1–11."},
                    {"id": "hc-deliverance", "name": "Deliverance", "blurb": "Questions 12–85."},
                    {"id": "hc-gratitude", "name": "Gratitude", "blurb": "Questions 86–129."},
                ],
            },
            {"id": "keach", "name": "The River Questions", "work": "Keach's Catechism", "blurb": "The Baptist Catechism, question by question.", "sections": blocks("keach", max(n for n, _, _ in keach))},
            {"id": "lords-prayer", "name": "The Prayer on the Stone", "work": "The Lord's Prayer", "blurb": "Matthew 6:9–13 in the King James Version.", "sections": [{"id": "prayer-lines", "name": "The prayer", "blurb": "Each verse, then the whole prayer."}]},
            {
                "id": "ten-words",
                "name": "The Ten Words",
                "work": "The Ten Commandments",
                "blurb": "Exodus 20:2–17 in the King James Version.",
                "sections": [
                    {"id": "commands-first", "name": "The first table", "blurb": "Exodus 20:2–11."},
                    {"id": "commands-second", "name": "The second table", "blurb": "Exodus 20:12–17."},
                ],
            },
        ],
    }
    write_pack(ROOT / "src" / "data" / "charter-atlas.json", atlas)
    print(f"WSC {len(wsc)} Heidelberg {len(heidelberg)} Keach {len(keach)}")
    print("APOSTLES", apostles)
    print("NICENE", nicene[:400], "...")
    print("ATHAN", athan[:300], "...")


def apocrypha_text(book: str, chapter: int, verse: int) -> str:
    path = Path(f"/tmp/kjvapoc/{book}-{chapter}.json")
    rows = json.loads(path.read_text(encoding="utf-8"))["data"]
    for row in rows:
        if int(row["verse"]) == verse:
            return row["text"]
    raise SystemExit(f"Missing {book} {chapter}:{verse}")


def build_deuterocanon() -> None:
    sirach_overrides = {
        (6, 14): "A faithful friend is a strong defence: and he that hath found such an one hath found a treasure.",
        (6, 16): "A faithful friend is the medicine of life; and they that fear the Lord shall find him.",
        (6, 37): "Let thy mind be upon the ordinances of the Lord, and meditate continually in his commandments: he shall establish thine heart, and give thee wisdom at thine own desire.",
    }
    # (book file, chapter, verse, reference, bookId, book name, topics, clue)
    chosen = [
        ("tobit", 4, 15, "Tobit 4:15", "tobit", "Tobit", ["character"], "A father's rule about what you would not want done to you."),
        ("tobit", 4, 7, "Tobit 4:7", "tobit", "Tobit", ["character"], "Counsel about giving, and a face not turned away."),
        ("tobit", 12, 8, "Tobit 12:8", "tobit", "Tobit", ["prayer"], "Prayer, fasting, and alms set side by side."),
        ("tobit", 12, 15, "Tobit 12:15", "tobit", "Tobit", ["faith"], "An angel names himself among seven who carry prayers."),
        ("tobit", 13, 1, "Tobit 13:1", "tobit", "Tobit", ["prayer"], "A short blessing of the God who lives for ever."),
        ("judith", 8, 16, "Judith 8:16", "judith", "Judith", ["faith"], "A warning not to bind the counsel of God."),
        ("judith", 9, 11, "Judith 9:11", "judith", "Judith", ["courage"], "A prayer that power does not stand in a crowd."),
        ("judith", 16, 13, "Judith 16:13", "judith", "Judith", ["prayer"], "A new song to the Lord."),
        ("judith", 16, 14, "Judith 16:14", "judith", "Judith", ["creation"], "Creation by a word and a spirit."),
        ("wisdom", 3, 1, "Wisdom 3:1", "wisdom-solomon", "Wisdom of Solomon", ["eternity", "faith"], "The souls of the righteous, and a hand that holds them."),
        ("wisdom", 6, 12, "Wisdom 6:12", "wisdom-solomon", "Wisdom of Solomon", ["wisdom"], "Wisdom is found by people who look for her."),
        ("wisdom", 7, 7, "Wisdom 7:7", "wisdom-solomon", "Wisdom of Solomon", ["prayer", "spirit"], "A prayer, and the spirit of wisdom that comes."),
        ("wisdom", 7, 26, "Wisdom 7:26", "wisdom-solomon", "Wisdom of Solomon", ["wisdom"], "Brightness, a mirror, and the image of goodness."),
        ("wisdom", 11, 24, "Wisdom 11:24", "wisdom-solomon", "Wisdom of Solomon", ["creation", "love"], "Love for everything that was made."),
        ("ecclesiasticus", 2, 1, "Sirach 2:1", "sirach", "Sirach (Ecclesiasticus)", ["character"], "Serving the Lord, and a soul made ready."),
        ("ecclesiasticus", 2, 11, "Sirach 2:11", "sirach", "Sirach (Ecclesiasticus)", ["grace"], "Compassion, mercy, and help in affliction."),
        ("ecclesiasticus", 6, 14, "Sirach 6:14", "sirach", "Sirach (Ecclesiasticus)", ["love"], "A faithful friend compared with a treasure."),
        ("ecclesiasticus", 6, 16, "Sirach 6:16", "sirach", "Sirach (Ecclesiasticus)", ["love", "wisdom"], "Friendship as a medicine, found by those who fear the Lord."),
        ("ecclesiasticus", 6, 37, "Sirach 6:37", "sirach", "Sirach (Ecclesiasticus)", ["scripture", "wisdom"], "Meditation on the commandments, and a heart made steady."),
        ("baruch", 3, 9, "Baruch 3:9", "baruch", "Baruch", ["wisdom", "scripture"], "Israel is told to hear the commandments of life."),
        ("baruch", 3, 37, "Baruch 3:37", "baruch", "Baruch", ["christ", "wisdom"], "Wisdom shown upon the earth."),
        ("baruch", 4, 4, "Baruch 4:4", "baruch", "Baruch", ["scripture"], "A happy people, because God's pleasure is made known."),
        ("baruch", 6, 6, "Baruch 6:6", "baruch", "Baruch", ["prayer"], "From the Letter of Jeremiah: worship spoken in the heart."),
        ("1maccabees", 2, 50, "1 Maccabees 2:50", "1-maccabees", "1 Maccabees", ["courage", "israel"], "A father tells his sons to be zealous for the law."),
        ("1maccabees", 3, 19, "1 Maccabees 3:19", "1-maccabees", "1 Maccabees", ["courage", "faith"], "Victory does not stand in the size of an army."),
        ("1maccabees", 3, 59, "1 Maccabees 3:59", "1-maccabees", "1 Maccabees", ["courage"], "A choice between dying in battle and watching the sanctuary fall."),
        ("1maccabees", 4, 36, "1 Maccabees 4:36", "1-maccabees", "1 Maccabees", ["israel"], "After the fight, a plan to cleanse the sanctuary."),
        ("2maccabees", 7, 9, "2 Maccabees 7:9", "2-maccabees", "2 Maccabees", ["eternity", "faith"], "A brother speaks of being raised by the King of the world."),
        ("2maccabees", 7, 28, "2 Maccabees 7:28", "2-maccabees", "2 Maccabees", ["creation"], "A mother points to heaven and earth made from nothing."),
        ("2maccabees", 12, 44, "2 Maccabees 12:44", "2-maccabees", "2 Maccabees", ["prayer", "eternity"], "Hope of rising, and prayer for the dead."),
        ("2maccabees", 12, 45, "2 Maccabees 12:45", "2-maccabees", "2 Maccabees", ["prayer", "faith"], "A holy thought for those who died godly."),
        ("songofthethree", 1, 3, "Song of the Three 1:3", "song-of-the-three", "Song of the Three", ["prayer"], "Azariah blesses the God of the fathers from the fire."),
        ("songofthethree", 1, 6, "Song of the Three 1:6", "song-of-the-three", "Song of the Three", ["repentance"], "A confession of sin from the furnace."),
        ("songofthethree", 1, 35, "Song of the Three 1:35", "song-of-the-three", "Song of the Three", ["creation", "prayer"], "All the works of the Lord are called to bless him."),
        ("songofthethree", 1, 67, "Song of the Three 1:67", "song-of-the-three", "Song of the Three", ["grace"], "Thanks, because mercy endures."),
        ("susanna", 1, 23, "Susanna 1:23", "susanna", "Susanna", ["character"], "Susanna would rather fall into unjust hands than sin."),
        ("susanna", 1, 45, "Susanna 1:45", "susanna", "Susanna", ["faith"], "As she is led to death, a young man is raised up."),
        ("susanna", 1, 46, "Susanna 1:46", "susanna", "Susanna", ["courage"], "A cry that he is clear of her blood."),
        ("susanna", 1, 62, "Susanna 1:62", "susanna", "Susanna", ["character"], "The law is applied, and innocent blood is spared."),
        ("belandthedragon", 1, 5, "Bel and the Dragon 1:5", "bel", "Bel and the Dragon", ["faith", "creation"], "Daniel will not worship an idol made with hands."),
        ("belandthedragon", 1, 25, "Bel and the Dragon 1:25", "bel", "Bel and the Dragon", ["faith"], "He names the Lord as the living God."),
        ("belandthedragon", 1, 41, "Bel and the Dragon 1:41", "bel", "Bel and the Dragon", ["faith"], "The king cries out that there is none beside the Lord."),
        ("esthergreek)", 14, 3, "Additions to Esther 14:3", "esther-additions", "Additions to Esther", ["prayer"], "Esther prays to the Lord God of Israel."),
        ("esthergreek)", 14, 12, "Additions to Esther 14:12", "esther-additions", "Additions to Esther", ["courage", "prayer"], "She asks to be known in the time of affliction."),
        ("esthergreek)", 14, 14, "Additions to Esther 14:14", "esther-additions", "Additions to Esther", ["prayer"], "A plea for deliverance from a woman with no other help."),
        ("esthergreek)", 10, 4, "Additions to Esther 10:4", "esther-additions", "Additions to Esther", ["faith"], "Mordecai says that God has done these things."),
    ]
    verses = []
    for book, chapter, verse_no, reference, book_id, book_name, topics, clue in chosen:
        if book == "ecclesiasticus" and (chapter, verse_no) in sirach_overrides:
            text = sirach_overrides[(chapter, verse_no)]
        else:
            text = apocrypha_text(book, chapter, verse_no)
        verses.append(
            item(
                id=f"deut-{book_id}-{chapter}-{verse_no}",
                reference=reference,
                text=text,
                book_id=book_id,
                book=book_name,
                section="deuterocanon",
                topics=topics,
                prompt="",
                clues=[clue],
                collection="deuterocanon",
            )
        )
        verses[-1].pop("prompt")
        verses[-1].pop("portion")
    counts: dict[str, int] = {}
    for verse in verses:
        counts[verse["bookId"]] = counts.get(verse["bookId"], 0) + 1
    bad = {book: count for book, count in counts.items() if count < 3 or count > 5}
    if bad:
        raise SystemExit(f"Deuterocanon counts out of range: {bad}")
    write_pack(
        ROOT / "src" / "data" / "canon" / "deuterocanon.json",
        {
            "id": "deuterocanon",
            "name": "The Hidden Archive",
            "translation": "KJV",
            "source": "King James Version Apocrypha (the deuterocanonical books printed with the 1611 Bible), public domain. Verses copied from the KJV text mirrored by wldeh/bible-api and checked against the Wikisource transcription of the King James Apocrypha where the two were compared (Tobit 4, Wisdom of Solomon, and Ecclesiasticus/Sirach). Sirach 6:14, 6:16, and 6:37 follow the Wikisource reading where the mirror had typos ('faithfull', 'owns desire'). Verse text is stored, not generated. Labeled here as deuterocanonical books (Catholic/Orthodox canon). Chapter and verse numbers follow this KJV arrangement: the Letter of Jeremiah is Baruch 6; the Song of the Three, Susanna, and Bel and the Dragon are separate books; the Additions to Esther use the Greek Esther chapter numbers.",
            "verses": verses,
        },
    )
    print("deuterocanon", counts)


def build_treasures() -> None:
    library = load_kjv()
    rows = [
        ("shekel", "Shekel of silver", "common", False, True, "gn", 23, 16, "Abraham weighs out silver for a burial field. A shekel was a weight of metal before it was a coin."),
        ("denarius", "Denarius", "common", False, True, "mt", 22, 19, "The KJV calls the tax coin a penny. It is the Roman denarius people brought to Jesus."),
        ("mite", "Widow's mite", "common", False, True, "mc", 12, 42, "Two tiny copper coins. The KJV calls them mites, which make a farthing."),
        ("lamp", "Clay oil lamp", "common", False, True, "sl", 119, 105, "Household lamps in ancient Judah were small clay bowls of oil. Scripture also calls God's word a lamp."),
        ("potsherd", "Potsherd", "common", False, True, "jó", 2, 8, "A broken piece of pottery. Job uses one, and archaeologists still date ruins by sherds like it."),
        ("mustard", "Mustard seed", "common", False, True, "mt", 17, 20, "A very small seed from a garden plant, used as a picture of faith."),
        ("drachma", "Lost drachma", "uncommon", False, False, "lc", 15, 8, "A Greek silver coin. The KJV says 'pieces of silver' in the story of the woman who sweeps her house."),
        ("alabaster", "Alabaster jar", "uncommon", False, False, "mc", 14, 3, "A stone flask of perfume, broken open as a gift."),
        ("sling", "Shepherd's sling stone", "uncommon", False, False, "1sm", 17, 40, "Smooth stones from a brook, the kind a shepherd kept in a bag."),
        ("scroll-fragment", "Scroll fragment", "uncommon", False, False, "jr", 36, 23, "A cut piece of a writing. Jehoiakim's knife is one famous example of a scroll in pieces."),
        ("frankincense", "Frankincense", "uncommon", False, False, "mt", 2, 11, "Resin from southern trees, burned as incense and brought among the magi's gifts."),
        ("myrrh", "Myrrh", "uncommon", False, False, "jo", 19, 39, "A bitter spice used for perfume and for burial."),
        ("ophir", "Gold of Ophir", "rare", False, False, "1rs", 9, 28, "A famous source of gold. The exact port of Ophir is still discussed; the gold in the story is not."),
        ("cedar", "Cedar of Lebanon", "rare", False, False, "sl", 92, 12, "Great cedars were cut in Lebanon and hauled for palaces and the temple."),
        ("onyx", "Ephod stone", "rare", False, False, "ex", 28, 9, "Onyx stones set on the high priest's garment, engraved with the names of the tribes."),
        ("talent", "Talent of silver", "rare", False, False, "mt", 25, 15, "A talent was a large weight of silver, not a skill. One talent was a fortune."),
        ("seal", "Centurion's seal", "rare", False, False, "mt", 27, 66, "A Roman seal on a stone meant the closure was official. The verse is about the tomb, not a relic we claim to hold."),
        ("pearl", "The Pearl of Great Price", "legendary", True, False, "mt", 13, 46, "One pearl, worth everything else. Only one of these can ever be found."),
        ("almond", "Almond blossom", "legendary", True, False, "nm", 17, 8, "Aaron's staff budded. This is a picture of that sign, not a claim to own the staff."),
        ("jordan", "Stone from the Jordan", "legendary", True, False, "js", 4, 20, "Joshua set up twelve stones as a memorial. This find stands for one of them, not a stone dug from the river today."),
        ("manna", "Jar of manna", "legendary", True, False, "ex", 16, 33, "A jar kept as a memorial of bread in the wilderness. The game's jar is a picture, not the ark's contents."),
    ]
    treasures = []
    for id_, name, rarity, unique, free, abbrev, chapter, verse, note in rows:
        quote = kjv_verse(library, abbrev, chapter, verse)
        book_names = {
            "gn": "Genesis", "mt": "Matthew", "mc": "Mark", "sl": "Psalm", "jó": "Job",
            "lc": "Luke", "1sm": "1 Samuel", "jr": "Jeremiah", "jo": "John",
            "1rs": "1 Kings", "ex": "Exodus", "nm": "Numbers", "js": "Joshua",
        }
        reference = f"{book_names[abbrev]} {chapter}:{verse}"
        treasures.append(
            {
                "id": id_,
                "name": name,
                "rarity": rarity,
                "unique": unique,
                "free": free,
                "reference": reference,
                "quote": quote,
                "note": note,
            }
        )
    payload = {
        "source": "Quotes copied verbatim from the public-domain KJV corpus (thiagobodruk/bible). Notes are original and do not claim that a real relic was recovered.",
        "treasures": treasures,
    }
    write_pack(ROOT / "src" / "data" / "treasures.json", payload)
    print("treasures", len(treasures))


def main() -> None:
    build_charter()
    build_deuterocanon()
    build_treasures()


if __name__ == "__main__":
    main()
