#!/usr/bin/env python3
"""Copy verified KJV lines from the public-domain corpus and attach key ideas.

Verse wording is read from the corpus. This script never writes a sentence
that was not in that file. Anchor words are checked against the copied text.
"""

from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CORPUS = Path("/tmp/kjv/en_kjv.json")
CANON = ROOT / "src" / "data" / "canon"
VERSES_PATH = ROOT / "src" / "data" / "verses.json"
ATLAS_PATH = ROOT / "src" / "data" / "atlas.json"

SOURCE = (
    "King James Version, public domain. Wording copied from the public-domain "
    "KJV JSON corpus at github.com/thiagobodruk/bible (cross-checked earlier "
    "against bible-api.com). No verse text was generated. A stray space before "
    "punctuation in that corpus was removed; the words were not changed."
)

# book display name -> (section id, minimum verses)
SECTIONS = [
    ("law", "The Five Gates", "Law", "The first stones. Five books of covenant, from the garden to the edge of the land.", "#c4a574"),
    ("history", "Halls of the Kings", "History", "Courts, battles, and returns. The long memory of a people.", "#8a5a3a"),
    ("wisdom", "Gardens of the Scribes", "Wisdom and poetry", "Songs, proverbs, and questions asked under the trees.", "#3d6b4e"),
    ("major-prophets", "The Great Watchtowers", "Major prophets", "High lamps kept burning over the city.", "#3d5c73"),
    ("minor-prophets", "The Twelve Lamps", "Minor prophets", "Twelve smaller flames, each set in its own niche.", "#a86b22"),
    ("gospels", "The Four Porches", "Gospels", "Four doorways into the life of Jesus.", "#c9842a"),
    ("acts", "The Open Road", "Acts", "The story leaves the city and takes to the roads.", "#4d7ea8"),
    ("pauline", "The Letter Cloister", "Pauline epistles", "Letters folded and carried from church to church.", "#5c4a38"),
    ("general", "The Shared Porch", "General epistles", "Shorter letters left where any traveler can read them.", "#8d5a62"),
    ("revelation", "The Last Sky", "Revelation", "The roof opens. The last book looks past the ruins.", "#2c3d55"),
]

BOOKS = {
    "law": ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"],
    "history": ["Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther"],
    "wisdom": ["Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon"],
    "major-prophets": ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel"],
    "minor-prophets": ["Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi"],
    "gospels": ["Matthew", "Mark", "Luke", "John"],
    "acts": ["Acts"],
    "pauline": ["Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon"],
    "general": ["Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude"],
    "revelation": ["Revelation"],
}

SHORT = {"Obadiah", "Philemon", "2 John", "3 John", "Jude", "Nahum", "Haggai"}
MAJOR = {"Genesis", "Psalms", "Isaiah", "Matthew", "John", "Romans", "Acts", "Revelation"}

SHRINES = [
    ("salvation", "The Open Gate", "Salvation", "How a person is brought home.", "#1f4d38"),
    ("christ", "The Living Stone", "Jesus Christ", "The one the doors were cut to remember.", "#8a3e32"),
    ("israel", "The Olive Court", "Israel", "The people of the covenant, and the promises kept for them.", "#6b7c3a"),
    ("character", "The High Name", "God's character", "Who God is: holy, faithful, merciful, unchanging.", "#3d5c73"),
    ("spirit", "Breath of the Lamps", "The Holy Spirit", "The breath that lights, teaches, and stays.", "#4d7ea8"),
    ("faith", "The Unseen Path", "Faith", "Trusting what is promised before it is seen.", "#a86b22"),
    ("prayer", "The Quiet Court", "Prayer", "Asking, thanking, and staying to listen.", "#8d7358"),
    ("grace", "The Given Gift", "Grace", "Favor that is not earned.", "#6b4a6e"),
    ("repentance", "The Washing Basin", "Sin and repentance", "What is wrong, and the turn back.", "#8a3e32"),
    ("creation", "The First Morning", "Creation", "The world spoken into being.", "#c4a574"),
    ("eternity", "The Far Shore", "Heaven and the coming King", "The life to come, and the return of Jesus.", "#2c3d55"),
    ("love", "The Bonded Court", "Love", "God's love, and the love he commands.", "#8d5a62"),
    ("courage", "The Steady Lamp", "Courage and fear", "Do not be afraid. He goes with you.", "#3d6b4e"),
    ("wisdom", "The Scribe's Stair", "Wisdom", "Skill for living, beginning with the fear of the Lord.", "#5c4a38"),
    ("church", "The Gathered Porch", "The church", "The people called together.", "#4d7ea8"),
    ("scripture", "The Lamp and the Path", "Scripture", "The word that is carried, and that carries.", "#a86b22"),
]


def cite(name: str) -> str:
    return "Psalm" if name == "Psalms" else name


def book_id(name: str) -> str:
    return cite(name).lower().replace(" ", "-")


def section_of(name: str) -> str:
    for sid, _title, _canon, _blurb, _color in SECTIONS:
        if name in BOOKS[sid]:
            return sid
    raise KeyError(name)


def tokens(text: str) -> set[str]:
    lowered = text.lower().replace("'", " ").replace("’", " ")
    lowered = re.sub(r"[^a-z0-9\s]", " ", lowered)
    return set(lowered.split())


def clean(text: str) -> str:
    text = text.replace("’", "'").replace("‘", "'")
    text = re.sub(r"\s+([,.;:?!])", r"\1", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# (book, chapter, verse, topics, ideas)
# idea: (id, label, "anchor words from the KJV line")
ROWS: list[tuple] = []


def add(book, ch, verse, topics, *ideas):
    ROWS.append((book, ch, verse, topics, ideas))


# --- Law ---
add("Genesis", 1, 1, ["creation", "character"], ("created", "God created in the beginning", "beginning god created"), ("world", "The heaven and the earth", "heaven earth"))
add("Genesis", 1, 27, ["creation", "character"], ("image", "God created people in his image", "god created man image"), ("male", "Male and female", "male female"))
add("Genesis", 12, 2, ["israel", "character"], ("nation", "God will make a great nation", "great nation"), ("bless", "Abraham will be a blessing", "bless thee"))
add("Genesis", 15, 6, ["faith", "israel"], ("believed", "He believed the Lord", "believed lord"), ("counted", "It was counted for righteousness", "counted righteousness"))
add("Genesis", 28, 15, ["courage", "character"], ("with", "I am with thee", "i am with thee"), ("keep", "I will not leave thee", "not leave thee"))
add("Genesis", 50, 20, ["character", "courage"], ("evil", "You meant evil", "ye thought evil"), ("good", "God meant it for good", "god meant it unto good"))
add("Exodus", 3, 14, ["character"], ("i-am", "God gives his name: I AM", "i am that i am"), ("sent", "I AM has sent Moses", "i am hath sent"))
add("Exodus", 14, 14, ["courage", "salvation"], ("fight", "The Lord will fight for you", "lord shall fight"), ("still", "You shall hold your peace", "hold your peace"))
add("Exodus", 20, 3, ["character"], ("gods", "No other gods", "no other gods"), ("before", "None before the Lord", "before me"))
add("Exodus", 20, 12, ["wisdom"], ("honour", "Honour father and mother", "honour thy father"), ("long", "That your days may be long", "days long"))
add("Leviticus", 19, 2, ["character"], ("holy", "Be holy, for I am holy", "ye shall be holy"), ("lord", "The Lord your God is holy", "i the lord"))
add("Leviticus", 19, 18, ["love"], ("love", "Love your neighbour as yourself", "love thy neighbour"), ("vengeance", "Do not take vengeance", "not avenge"))
add("Leviticus", 17, 11, ["salvation", "repentance"], ("blood", "The life is in the blood", "life of the flesh is in the blood"), ("atonement", "Blood makes atonement", "atonement"))
add("Numbers", 6, 24, ["prayer", "israel"], ("bless", "The Lord bless thee", "lord bless thee"), ("keep", "And keep thee", "keep thee"))
add("Numbers", 14, 18, ["character", "repentance"], ("mercy", "The Lord is longsuffering and merciful", "longsuffering great mercy"), ("pardon", "He forgives iniquity", "forgiving iniquity"))
add("Numbers", 23, 19, ["character"], ("not-man", "God is not a man that he should lie", "god is not a man"), ("perform", "He will do what he has spoken", "spoken and shall he not make it good"))
add("Deuteronomy", 6, 4, ["israel", "character"], ("one", "The Lord our God is one Lord", "lord our god is one"), ("hear", "Hear, O Israel", "hear o israel"))
add("Deuteronomy", 6, 5, ["love", "israel"], ("love", "Love the Lord with all your heart", "love the lord thy god"), ("all", "With all the heart, soul, and might", "all thine heart"))
add("Deuteronomy", 8, 3, ["scripture", "faith"], ("bread", "Man does not live by bread alone", "not live by bread"), ("word", "But by every word of the Lord", "word that proceedeth"))
add("Deuteronomy", 31, 6, ["courage"], ("strong", "Be strong and of a good courage", "strong good courage"), ("forsake", "He will not fail thee nor forsake thee", "not fail thee"))
# --- History ---
add("Joshua", 1, 8, ["scripture", "wisdom"], ("book", "This book of the law shall not depart", "book of the law"), ("prosper", "Then thou shalt have good success", "good success"))
add("Joshua", 24, 15, ["faith", "israel"], ("choose", "Choose you this day whom ye will serve", "choose you this day"), ("house", "As for me and my house, we will serve the Lord", "my house we will serve"))
add("Judges", 6, 12, ["courage", "character"], ("with", "The Lord is with thee", "lord is with thee"), ("mighty", "A mighty man of valour", "mighty man of valour"))
add("Judges", 6, 16, ["courage"], ("surely", "Surely I will be with thee", "surely i will be with thee"), ("smite", "You shall strike the Midianites", "thou shalt smite"))
add("Judges", 21, 25, ["wisdom", "israel"], ("king", "There was no king in Israel", "no king in israel"), ("right", "Every man did what was right in his own eyes", "right in his own eyes"))
add("Ruth", 1, 16, ["faith", "love"], ("goest", "Where you go, I will go", "whither thou goest i will go"), ("god", "Your people and your God will be mine", "thy god my god"))
add("Ruth", 2, 12, ["character", "courage"], ("reward", "The Lord repay your work", "lord recompense"), ("wings", "Under whose wings you have come to trust", "wings thou art come to trust"))
add("Ruth", 4, 14, ["israel", "character"], ("blessed", "Blessed be the Lord", "blessed be the lord"), ("kinsman", "He has not left you without a kinsman", "not left thee this day without a kinsman"))
add("1 Samuel", 2, 2, ["character"], ("holy", "There is none holy as the Lord", "none holy as the lord"), ("rock", "Neither is there any rock like our God", "rock like our god"))
add("1 Samuel", 3, 10, ["prayer", "faith"], ("speak", "Speak, Lord, for thy servant heareth", "speak lord"), ("servant", "The servant is listening", "servant heareth"))
add("1 Samuel", 16, 7, ["character", "wisdom"], ("looketh", "The Lord looks on the heart", "looketh on the heart"), ("appearance", "Man looks on the outward appearance", "outward appearance"))
add("2 Samuel", 7, 22, ["character", "israel"], ("great", "Thou art great, O Lord God", "thou art great"), ("none", "There is none like thee", "neither is there any god beside thee"))
add("2 Samuel", 22, 2, ["courage", "character"], ("rock", "The Lord is my rock and my fortress", "lord is my rock"), ("deliverer", "And my deliverer", "my deliverer"))
add("2 Samuel", 22, 31, ["character", "scripture"], ("way", "As for God, his way is perfect", "his way is perfect"), ("word", "The word of the Lord is tried", "word of the lord is tried"))
add("1 Kings", 8, 23, ["prayer", "character"], ("mercy", "Who keepest covenant and mercy", "covenant and mercy"), ("walk", "With servants who walk before thee", "walk before thee"))
add("1 Kings", 8, 56, ["character", "israel"], ("rest", "The Lord has given rest", "hath given rest"), ("failed", "Not one word of his good promise has failed", "not failed one word"))
add("1 Kings", 18, 21, ["faith", "repentance"], ("halt", "How long will you halt between two opinions", "halt ye between two opinions"), ("follow", "If the Lord be God, follow him", "if the lord be god follow him"))
add("2 Kings", 6, 16, ["courage", "faith"], ("fear", "Fear not", "fear not"), ("more", "They that be with us are more", "they that be with us are more"))
add("2 Kings", 19, 15, ["prayer", "character"], ("made", "Thou hast made heaven and earth", "made heaven and earth"), ("god", "Thou art the God, even thou alone", "thou art the god"))
add("2 Kings", 22, 19, ["repentance"], ("tender", "Your heart was tender", "thine heart was tender"), ("humbled", "Thou hast humbled thyself before the Lord", "humbled thyself"))
add("1 Chronicles", 16, 11, ["prayer", "courage"], ("seek", "Seek the Lord and his strength", "seek the lord and his strength"), ("face", "Seek his face continually", "seek his face"))
add("1 Chronicles", 16, 34, ["character", "love"], ("thanks", "Give thanks to the Lord", "o give thanks"), ("mercy", "His mercy endureth for ever", "mercy endureth for ever"))
add("1 Chronicles", 29, 11, ["character", "creation"], ("thine", "Thine is the greatness and the power", "thine o lord is the greatness"), ("kingdom", "Thine is the kingdom", "thine is the kingdom"))
add("2 Chronicles", 7, 14, ["prayer", "repentance", "israel"], ("humble", "If my people humble themselves and pray", "humble themselves and pray"), ("heal", "Then I will forgive and heal their land", "forgive their sin and will heal"))
add("2 Chronicles", 16, 9, ["character", "courage"], ("eyes", "The eyes of the Lord run through the earth", "eyes of the lord"), ("strong", "To show himself strong for the perfect heart", "shew himself strong"))
add("2 Chronicles", 20, 15, ["courage", "faith"], ("battle", "The battle is not yours, but God's", "battle is not yours but god"), ("fear", "Be not afraid nor dismayed", "be not afraid"))
add("Ezra", 3, 11, ["character", "israel"], ("mercy", "His mercy endureth for ever", "mercy endureth for ever"), ("praise", "They praised the Lord", "praised the lord"))
add("Ezra", 7, 10, ["scripture", "wisdom"], ("prepare", "Ezra prepared his heart to seek the law", "prepared his heart"), ("do", "To seek, to do, and to teach", "to do it and to teach"))
add("Ezra", 8, 22, ["faith", "prayer"], ("hand", "The hand of our God is upon them that seek him", "hand of our god"), ("seek", "For good upon them that seek him", "seek him"))
add("Nehemiah", 4, 14, ["courage"], ("fight", "Fight for your families", "fight for your brethren"), ("remember", "Remember the Lord, which is great", "remember the lord"))
add("Nehemiah", 8, 10, ["courage", "character"], ("joy", "The joy of the Lord is your strength", "joy of the lord is your strength"), ("grieve", "Do not grieve", "neither be ye sorry"))
add("Nehemiah", 9, 6, ["creation", "character"], ("made", "Thou hast made heaven and earth", "thou hast made heaven"), ("preserve", "Thou preservest them all", "thou preservest them all"))
add("Esther", 4, 14, ["courage", "israel"], ("time", "For such a time as this", "come to the kingdom for such a time"), ("hold", "If you hold your peace, deliverance will rise elsewhere", "holdest thy peace"))
add("Esther", 4, 16, ["courage", "prayer", "faith"], ("fast", "Fast for me", "fast ye for me"), ("perish", "If I perish, I perish", "if i perish i perish"))
add("Esther", 9, 22, ["israel", "love"], ("sorrow", "Sorrow turned to joy", "turned unto them from sorrow to joy"), ("feast", "Days of feasting and gladness", "feasting and joy"))
# --- Wisdom ---
add("Job", 1, 21, ["character", "faith"], ("gave", "The Lord gave, and the Lord hath taken away", "lord gave"), ("blessed", "Blessed be the name of the Lord", "blessed be the name"))
add("Job", 19, 25, ["christ", "eternity", "faith"], ("redeemer", "I know that my redeemer liveth", "my redeemer liveth"), ("stand", "He shall stand at the latter day upon the earth", "stand at the latter day"))
add("Job", 23, 10, ["faith", "character"], ("way", "He knoweth the way that I take", "knoweth the way"), ("gold", "When he has tried me, I shall come forth as gold", "come forth as gold"))
add("Job", 42, 2, ["character", "faith"], ("canst", "I know that thou canst do every thing", "thou canst do every thing"), ("purpose", "No thought of thine can be hindered", "no thought can be withholden"))
add("Psalms", 1, 2, ["wisdom", "scripture"], ("delight", "His delight is in the law of the Lord", "delight is in the law"), ("meditate", "In his law doth he meditate day and night", "meditate day and night"))
add("Psalms", 19, 1, ["creation", "character"], ("heavens", "The heavens declare the glory of God", "heavens declare the glory"), ("firmament", "The firmament sheweth his handywork", "firmament sheweth"))
add("Psalms", 27, 1, ["courage", "faith"], ("light", "The Lord is my light and my salvation", "lord is my light"), ("fear", "Whom shall I fear", "whom shall i fear"))
add("Psalms", 34, 8, ["character", "faith"], ("taste", "O taste and see that the Lord is good", "taste and see"), ("trust", "Blessed is the man that trusteth in him", "trusteth in him"))
add("Psalms", 37, 4, ["prayer", "faith"], ("delight", "Delight thyself also in the Lord", "delight thyself"), ("desires", "He shall give thee the desires of thine heart", "desires of thine heart"))
add("Psalms", 51, 10, ["repentance", "prayer"], ("clean", "Create in me a clean heart", "create in me a clean heart"), ("spirit", "Renew a right spirit within me", "renew a right spirit"))
add("Psalms", 103, 12, ["repentance", "love", "grace"], ("east", "As far as the east is from the west", "east from the west"), ("transgressions", "So far hath he removed our transgressions", "removed our transgressions"))
add("Psalms", 121, 1, ["courage", "faith"], ("hills", "I will lift up mine eyes unto the hills", "lift up mine eyes"), ("help", "From whence cometh my help", "whence cometh my help"))
add("Psalms", 121, 2, ["faith", "character"], ("help", "My help cometh from the Lord", "help cometh from the lord"), ("made", "Which made heaven and earth", "made heaven and earth"))
add("Psalms", 139, 14, ["creation", "character"], ("wonderfully", "I am fearfully and wonderfully made", "fearfully and wonderfully made"), ("praise", "Marvellous are thy works", "marvellous are thy works"))
add("Proverbs", 1, 7, ["wisdom", "character"], ("fear", "The fear of the Lord is the beginning of knowledge", "fear of the lord is the beginning"), ("fools", "Fools despise wisdom and instruction", "fools despise wisdom"))
add("Proverbs", 4, 23, ["wisdom"], ("heart", "Keep thy heart with all diligence", "keep thy heart"), ("issues", "Out of it are the issues of life", "issues of life"))
add("Proverbs", 9, 10, ["wisdom", "character"], ("fear", "The fear of the Lord is the beginning of wisdom", "fear of the lord is the beginning of wisdom"), ("knowledge", "The knowledge of the holy is understanding", "knowledge of the holy"))
add("Proverbs", 16, 3, ["faith", "wisdom"], ("commit", "Commit thy works unto the Lord", "commit thy works"), ("thoughts", "Thy thoughts shall be established", "thoughts shall be established"))
add("Proverbs", 18, 10, ["courage", "character"], ("tower", "The name of the Lord is a strong tower", "name of the lord is a strong tower"), ("safe", "The righteous runneth into it, and is safe", "is safe"))
add("Ecclesiastes", 3, 1, ["wisdom"], ("season", "To every thing there is a season", "to every thing there is a season"), ("purpose", "And a time to every purpose under the heaven", "time to every purpose"))
add("Ecclesiastes", 3, 11, ["creation", "eternity", "character"], ("beautiful", "He hath made every thing beautiful in his time", "made every thing beautiful"), ("world", "He hath set the world in their heart", "set the world in their heart"))
add("Ecclesiastes", 12, 13, ["wisdom", "character"], ("fear", "Fear God, and keep his commandments", "fear god and keep his commandments"), ("whole", "This is the whole duty of man", "whole duty of man"))
add("Song of Solomon", 2, 1, ["love", "christ"], ("rose", "I am the rose of Sharon", "rose of sharon"), ("lily", "And the lily of the valleys", "lily of the valleys"))
add("Song of Solomon", 2, 4, ["love"], ("banner", "His banner over me was love", "banner over me was love"), ("banqueting", "He brought me to the banqueting house", "banqueting house"))
add("Song of Solomon", 8, 7, ["love"], ("waters", "Many waters cannot quench love", "many waters cannot quench love"), ("drown", "Neither can the floods drown it", "floods drown it"))
# --- Major prophets ---
add("Isaiah", 7, 14, ["christ", "israel"], ("virgin", "A virgin shall conceive and bear a son", "virgin shall conceive"), ("immanuel", "And shall call his name Immanuel", "call his name immanuel"))
add("Isaiah", 9, 6, ["christ", "eternity"], ("child", "Unto us a child is born", "unto us a child is born"), ("prince", "His name shall be called Wonderful, Counsellor, the mighty God, the Prince of Peace", "prince of peace"))
add("Isaiah", 26, 3, ["courage", "faith"], ("peace", "Thou wilt keep him in perfect peace", "perfect peace"), ("mind", "Whose mind is stayed on thee", "mind is stayed on thee"))
add("Isaiah", 40, 8, ["scripture", "character"], ("grass", "The grass withereth, the flower fadeth", "grass withereth"), ("word", "The word of our God shall stand for ever", "word of our god shall stand"))
add("Isaiah", 53, 5, ["christ", "salvation", "repentance"], ("wounded", "He was wounded for our transgressions", "wounded for our transgressions"), ("healed", "With his stripes we are healed", "with his stripes we are healed"))
add("Isaiah", 53, 6, ["repentance", "salvation", "christ"], ("sheep", "All we like sheep have gone astray", "all we like sheep"), ("laid", "The Lord hath laid on him the iniquity of us all", "laid on him the iniquity"))
add("Isaiah", 55, 8, ["character", "wisdom"], ("thoughts", "My thoughts are not your thoughts", "my thoughts are not your thoughts"), ("ways", "Neither are your ways my ways", "your ways my ways"))
add("Jeremiah", 17, 7, ["faith", "character"], ("trusteth", "Blessed is the man that trusteth in the Lord", "trusteth in the lord"), ("hope", "Whose hope the Lord is", "whose hope the lord is"))
add("Jeremiah", 31, 3, ["love", "israel"], ("loved", "I have loved thee with an everlasting love", "loved thee with an everlasting love"), ("drawn", "Therefore with lovingkindness have I drawn thee", "lovingkindness have i drawn thee"))
add("Jeremiah", 32, 17, ["character", "creation", "faith"], ("made", "Thou hast made the heaven and the earth", "made the heaven and the earth"), ("hard", "There is nothing too hard for thee", "nothing too hard for thee"))
add("Jeremiah", 33, 3, ["prayer", "character"], ("call", "Call unto me, and I will answer thee", "call unto me and i will answer"), ("great", "And shew thee great and mighty things", "great and mighty things"))
add("Lamentations", 3, 22, ["love", "character", "grace"], ("mercies", "It is of the Lord's mercies that we are not consumed", "lord mercies"), ("fail", "His compassions fail not", "compassions fail not"))
add("Lamentations", 3, 23, ["character", "faith"], ("new", "They are new every morning", "new every morning"), ("faithfulness", "Great is thy faithfulness", "great is thy faithfulness"))
add("Lamentations", 3, 25, ["faith", "courage"], ("good", "The Lord is good unto them that wait for him", "lord is good unto them that wait"), ("soul", "To the soul that seeketh him", "soul that seeketh him"))
add("Ezekiel", 18, 32, ["repentance", "character"], ("pleasure", "I have no pleasure in the death of him that dieth", "no pleasure in the death"), ("turn", "Turn yourselves, and live", "turn yourselves and live"))
add("Ezekiel", 36, 26, ["spirit", "repentance", "israel"], ("heart", "A new heart also will I give you", "new heart"), ("spirit", "A new spirit will I put within you", "new spirit will i put within you"))
add("Ezekiel", 37, 5, ["spirit", "israel"], ("breath", "I will cause breath to enter into you", "cause breath to enter"), ("live", "And ye shall live", "ye shall live"))
add("Daniel", 2, 20, ["character", "wisdom"], ("blessed", "Blessed be the name of God for ever and ever", "blessed be the name of god"), ("wisdom", "Wisdom and might are his", "wisdom and might are his"))
add("Daniel", 3, 17, ["faith", "courage"], ("able", "Our God is able to deliver us", "our god whom we serve is able"), ("furnace", "To deliver us from the burning fiery furnace", "burning fiery furnace"))
add("Daniel", 3, 18, ["faith", "courage"], ("not", "But if not, we will not serve thy gods", "but if not"), ("worship", "We will not worship the golden image", "nor worship the golden image"))
add("Daniel", 6, 26, ["character", "eternity"], ("stedfast", "He is the living God, and stedfast for ever", "living god and stedfast"), ("kingdom", "His kingdom shall not be destroyed", "kingdom that which shall not be destroyed"))
# --- Minor prophets ---
add("Hosea", 6, 3, ["faith", "character"], ("know", "Then shall we know, if we follow on to know the Lord", "follow on to know the lord"), ("rain", "He shall come unto us as the rain", "come unto us as the rain"))
add("Hosea", 6, 6, ["repentance", "love", "character"], ("mercy", "I desired mercy, and not sacrifice", "desired mercy and not sacrifice"), ("knowledge", "The knowledge of God more than burnt offerings", "knowledge of god"))
add("Hosea", 14, 4, ["love", "repentance", "israel"], ("heal", "I will heal their backsliding", "i will heal their backsliding"), ("love", "I will love them freely", "love them freely"))
add("Joel", 2, 13, ["repentance", "character"], ("heart", "Rend your heart, and not your garments", "rend your heart"), ("gracious", "He is gracious and merciful, slow to anger", "gracious and merciful"))
add("Joel", 2, 28, ["spirit", "israel"], ("pour", "I will pour out my spirit upon all flesh", "pour out my spirit"), ("prophesy", "Your sons and your daughters shall prophesy", "sons and your daughters shall prophesy"))
add("Joel", 2, 32, ["salvation"], ("call", "Whosoever shall call on the name of the Lord shall be delivered", "whosoever shall call"), ("name", "On the name of the Lord", "name of the lord"))
add("Amos", 3, 2, ["israel", "character"], ("known", "You only have I known of all the families of the earth", "you only have i known"), ("punish", "Therefore I will punish you", "i will punish you"))
add("Amos", 5, 4, ["repentance", "israel"], ("seek", "Seek ye me, and ye shall live", "seek ye me"), ("live", "And ye shall live", "ye shall live"))
add("Amos", 5, 24, ["wisdom", "character"], ("judgment", "Let judgment run down as waters", "judgment run down as waters"), ("righteousness", "And righteousness as a mighty stream", "righteousness as a mighty stream"))
add("Obadiah", 1, 15, ["eternity", "character"], ("day", "The day of the Lord is near", "day of the lord is near"), ("done", "As thou hast done, it shall be done unto thee", "as thou hast done"))
add("Obadiah", 1, 17, ["israel", "salvation"], ("zion", "Upon mount Zion shall be deliverance", "mount zion shall be deliverance"), ("holiness", "And there shall be holiness", "there shall be holiness"))
add("Jonah", 2, 2, ["prayer", "salvation"], ("cried", "I cried by reason of mine affliction unto the Lord", "i cried"), ("heard", "And he heard me", "he heard me"))
add("Jonah", 2, 9, ["salvation", "character"], ("salvation", "Salvation is of the Lord", "salvation is of the lord"), ("pay", "I will pay that that I have vowed", "i will pay"))
add("Jonah", 4, 2, ["character", "repentance"], ("gracious", "Thou art a gracious God, and merciful", "gracious god and merciful"), ("kindness", "Slow to anger, and of great kindness", "slow to anger and of great kindness"))
add("Micah", 5, 2, ["christ", "israel", "eternity"], ("bethlehem", "Out of Bethlehem shall he come forth", "beth lehem ephratah"), ("ruler", "A ruler in Israel, from of old, from everlasting", "ruler in israel"))
add("Micah", 7, 7, ["faith", "courage"], ("look", "I will look unto the Lord", "i will look unto the lord"), ("hear", "My God will hear me", "god will hear me"))
add("Micah", 7, 18, ["character", "repentance", "love"], ("pardoneth", "Who is a God like unto thee, that pardoneth iniquity", "pardoneth iniquity"), ("mercy", "He delighteth in mercy", "delighteth in mercy"))
add("Nahum", 1, 3, ["character"], ("slow", "The Lord is slow to anger, and great in power", "slow to anger"), ("guilty", "And will not at all acquit the wicked", "not at all acquit"))
add("Nahum", 1, 7, ["character", "courage"], ("good", "The Lord is good, a strong hold in the day of trouble", "lord is good a strong hold"), ("trust", "He knoweth them that trust in him", "knoweth them that trust"))
add("Habakkuk", 2, 4, ["faith"], ("just", "The just shall live by his faith", "just shall live by his faith"), ("lifted", "His soul which is lifted up is not upright", "lifted up is not upright"))
add("Habakkuk", 2, 14, ["character", "eternity"], ("filled", "The earth shall be filled with the knowledge of the glory of the Lord", "earth shall be filled"), ("waters", "As the waters cover the sea", "waters cover the sea"))
add("Habakkuk", 3, 18, ["faith", "courage"], ("rejoice", "Yet I will rejoice in the Lord", "i will rejoice in the lord"), ("salvation", "I will joy in the God of my salvation", "god of my salvation"))
add("Zephaniah", 3, 17, ["love", "courage", "israel"], ("midst", "The Lord thy God in the midst of thee is mighty", "lord thy god in the midst"), ("rejoice", "He will rejoice over thee with joy", "rejoice over thee with joy"))
add("Zephaniah", 3, 9, ["israel", "prayer"], ("pure", "I will turn to the people a pure language", "pure language"), ("call", "That they may call upon the name of the Lord", "call upon the name"))
add("Zephaniah", 3, 14, ["israel", "courage"], ("sing", "Sing, O daughter of Zion", "sing o daughter of zion"), ("rejoice", "Be glad and rejoice, O Israel", "rejoice with all the heart"))
add("Haggai", 1, 5, ["wisdom", "repentance"], ("consider", "Consider your ways", "consider your ways"), ("saith", "Thus saith the Lord of hosts", "saith the lord of hosts"))
add("Haggai", 2, 4, ["courage", "character"], ("strong", "Be strong and work, for I am with you", "be strong and work"), ("with", "I am with you, saith the Lord", "i am with you"))
add("Zechariah", 1, 3, ["repentance", "character"], ("turn", "Turn ye unto me, and I will turn unto you", "turn ye unto me"), ("saith", "Saith the Lord of hosts", "saith the lord of hosts"))
add("Zechariah", 4, 6, ["spirit", "courage"], ("might", "Not by might, nor by power", "not by might nor by power"), ("spirit", "But by my spirit, saith the Lord", "by my spirit"))
add("Zechariah", 9, 9, ["christ", "israel"], ("king", "Thy King cometh unto thee", "thy king cometh"), ("lowly", "Just, and having salvation; lowly, and riding upon an ass", "lowly and riding upon an ass"))
add("Malachi", 3, 6, ["character", "israel"], ("change", "I am the Lord, I change not", "i am the lord i change not"), ("consumed", "Therefore ye sons of Jacob are not consumed", "not consumed"))
add("Malachi", 3, 10, ["faith", "character"], ("tithes", "Bring ye all the tithes into the storehouse", "bring ye all the tithes"), ("blessing", "And prove me, if I will not open the windows of heaven", "windows of heaven"))
add("Malachi", 4, 2, ["christ", "eternity"], ("sun", "The Sun of righteousness shall arise", "sun of righteousness"), ("healing", "With healing in his wings", "healing in his wings"))
# --- Gospels ---
add("Matthew", 1, 21, ["christ", "salvation"], ("jesus", "Thou shalt call his name Jesus", "call his name jesus"), ("save", "He shall save his people from their sins", "save his people from their sins"))
add("Matthew", 4, 4, ["scripture", "christ"], ("written", "It is written", "it is written"), ("word", "Man shall live by every word that proceedeth out of the mouth of God", "every word that proceedeth"))
add("Matthew", 5, 14, ["church", "courage"], ("light", "Ye are the light of the world", "ye are the light of the world"), ("city", "A city that is set on an hill cannot be hid", "city that is set on an hill"))
add("Matthew", 6, 9, ["prayer"], ("father", "Our Father which art in heaven", "our father which art in heaven"), ("hallowed", "Hallowed be thy name", "hallowed be thy name"))
add("Matthew", 7, 7, ["prayer", "faith"], ("ask", "Ask, and it shall be given you", "ask and it shall be given"), ("seek", "Seek, and ye shall find", "seek and ye shall find"))
add("Matthew", 16, 18, ["church", "christ"], ("church", "Upon this rock I will build my church", "i will build my church"), ("gates", "The gates of hell shall not prevail against it", "gates of hell shall not prevail"))
add("Matthew", 22, 37, ["love", "wisdom"], ("love", "Thou shalt love the Lord thy God", "love the lord thy god"), ("heart", "With all thy heart, and with all thy soul, and with all thy mind", "all thy heart"))
add("Matthew", 24, 30, ["eternity", "christ"], ("coming", "They shall see the Son of man coming", "son of man coming"), ("clouds", "Coming in the clouds of heaven with power and great glory", "clouds of heaven"))
add("Matthew", 28, 18, ["christ", "church"], ("power", "All power is given unto me in heaven and in earth", "all power is given unto me"), ("heaven", "In heaven and in earth", "heaven and in earth"))
add("Mark", 1, 15, ["repentance", "faith", "christ"], ("time", "The time is fulfilled, and the kingdom of God is at hand", "kingdom of god is at hand"), ("repent", "Repent ye, and believe the gospel", "repent ye and believe the gospel"))
add("Mark", 8, 34, ["faith", "christ"], ("deny", "Let him deny himself, and take up his cross", "deny himself and take up his cross"), ("follow", "And follow me", "follow me"))
add("Mark", 10, 45, ["christ", "salvation"], ("serve", "The Son of man came not to be ministered unto, but to minister", "not to be ministered unto"), ("ransom", "To give his life a ransom for many", "ransom for many"))
add("Mark", 16, 15, ["church", "salvation"], ("go", "Go ye into all the world, and preach the gospel", "go ye into all the world"), ("creature", "Preach the gospel to every creature", "preach the gospel to every creature"))
add("Luke", 1, 37, ["faith", "character"], ("nothing", "With God nothing shall be impossible", "with god nothing shall be impossible"), ("god", "With God", "with god"))
add("Luke", 2, 11, ["christ", "salvation"], ("born", "Unto you is born this day a Saviour", "unto you is born this day"), ("christ", "Which is Christ the Lord", "christ the lord"))
add("Luke", 6, 31, ["love", "wisdom"], ("do", "As ye would that men should do to you, do ye also to them", "as ye would that men should do to you"), ("likewise", "Do ye also to them likewise", "do ye also to them"))
add("Luke", 11, 9, ["prayer", "faith"], ("ask", "Ask, and it shall be given you", "ask and it shall be given you"), ("knock", "Knock, and it shall be opened unto you", "knock and it shall be opened"))
add("Luke", 19, 10, ["christ", "salvation"], ("seek", "The Son of man is come to seek and to save that which was lost", "seek and to save"), ("lost", "That which was lost", "which was lost"))
add("Luke", 24, 6, ["christ", "eternity"], ("risen", "He is not here, but is risen", "he is not here but is risen"), ("remember", "Remember how he spake unto you", "remember how he spake"))
add("John", 1, 12, ["salvation", "christ", "faith"], ("received", "As many as received him", "as many as received him"), ("sons", "To them gave he power to become the sons of God", "power to become the sons of god"))
add("John", 1, 14, ["christ", "grace"], ("word", "The Word was made flesh, and dwelt among us", "word was made flesh"), ("grace", "Full of grace and truth", "full of grace and truth"))
add("John", 8, 32, ["scripture", "christ", "wisdom"], ("truth", "Ye shall know the truth", "know the truth"), ("free", "And the truth shall make you free", "truth shall make you free"))
add("John", 10, 10, ["christ", "salvation"], ("life", "I am come that they might have life", "i am come that they might have life"), ("abundantly", "And that they might have it more abundantly", "more abundantly"))
add("John", 11, 25, ["christ", "eternity", "faith"], ("resurrection", "I am the resurrection, and the life", "i am the resurrection and the life"), ("believeth", "He that believeth in me, though he were dead, yet shall he live", "though he were dead yet shall he live"))
add("John", 14, 3, ["eternity", "christ"], ("come", "I will come again, and receive you unto myself", "i will come again"), ("where", "That where I am, there ye may be also", "where i am there ye may be also"))
add("John", 14, 27, ["courage", "christ"], ("peace", "Peace I leave with you, my peace I give unto you", "peace i leave with you"), ("afraid", "Let not your heart be troubled, neither let it be afraid", "neither let it be afraid"))
add("John", 15, 13, ["love", "christ"], ("love", "Greater love hath no man than this", "greater love hath no man"), ("lay", "That a man lay down his life for his friends", "lay down his life for his friends"))
add("John", 17, 17, ["scripture", "prayer"], ("sanctify", "Sanctify them through thy truth", "sanctify them through thy truth"), ("word", "Thy word is truth", "thy word is truth"))
# --- Acts ---
add("Acts", 1, 8, ["spirit", "church", "courage"], ("power", "Ye shall receive power, after that the Holy Ghost is come", "ye shall receive power"), ("witnesses", "Ye shall be witnesses unto me", "ye shall be witnesses"))
add("Acts", 1, 11, ["eternity", "christ"], ("come", "This same Jesus shall so come in like manner", "this same jesus shall so come"), ("heaven", "As ye have seen him go into heaven", "go into heaven"))
add("Acts", 2, 21, ["salvation"], ("call", "Whosoever shall call on the name of the Lord shall be saved", "whosoever shall call"), ("saved", "Shall be saved", "shall be saved"))
add("Acts", 2, 38, ["repentance", "spirit", "salvation"], ("repent", "Repent, and be baptized", "repent and be baptized"), ("gift", "Ye shall receive the gift of the Holy Ghost", "gift of the holy ghost"))
add("Acts", 2, 42, ["church", "prayer"], ("apostles", "They continued stedfastly in the apostles' doctrine", "apostles doctrine"), ("prayers", "And in prayers", "and in prayers"))
add("Acts", 4, 12, ["salvation", "christ"], ("name", "There is none other name under heaven", "none other name under heaven"), ("saved", "Whereby we must be saved", "whereby we must be saved"))
add("Acts", 16, 31, ["salvation", "faith", "christ"], ("believe", "Believe on the Lord Jesus Christ, and thou shalt be saved", "believe on the lord jesus christ"), ("house", "And thy house", "and thy house"))
# --- Pauline ---
add("Romans", 1, 16, ["salvation", "faith", "courage"], ("ashamed", "I am not ashamed of the gospel of Christ", "not ashamed of the gospel"), ("power", "It is the power of God unto salvation", "power of god unto salvation"))
add("Romans", 5, 1, ["salvation", "faith", "grace"], ("justified", "Being justified by faith, we have peace with God", "justified by faith"), ("peace", "We have peace with God through our Lord Jesus Christ", "peace with god"))
add("Romans", 8, 1, ["salvation", "christ", "grace"], ("condemnation", "There is therefore now no condemnation", "no condemnation"), ("christ", "To them which are in Christ Jesus", "in christ jesus"))
add("Romans", 8, 39, ["love", "eternity", "faith"], ("separate", "Nothing shall be able to separate us from the love of God", "separate us from the love of god"), ("christ", "Which is in Christ Jesus our Lord", "christ jesus our lord"))
add("Romans", 10, 9, ["salvation", "faith", "christ"], ("confess", "If thou shalt confess with thy mouth the Lord Jesus", "confess with thy mouth"), ("believe", "And believe that God hath raised him from the dead, thou shalt be saved", "believe in thine heart"))
add("Romans", 10, 13, ["salvation"], ("call", "Whosoever shall call upon the name of the Lord shall be saved", "whosoever shall call"), ("saved", "Shall be saved", "shall be saved"))
add("Romans", 12, 1, ["church", "repentance"], ("present", "Present your bodies a living sacrifice", "present your bodies"), ("reasonable", "Which is your reasonable service", "reasonable service"))
add("Romans", 12, 2, ["wisdom", "repentance"], ("conformed", "Be not conformed to this world", "be not conformed"), ("transformed", "But be ye transformed by the renewing of your mind", "transformed by the renewing"))
add("1 Corinthians", 1, 18, ["salvation", "christ"], ("cross", "The preaching of the cross is to them that perish foolishness", "preaching of the cross"), ("power", "But unto us which are saved it is the power of God", "power of god"))
add("1 Corinthians", 6, 19, ["spirit", "church"], ("temple", "Your body is the temple of the Holy Ghost", "temple of the holy ghost"), ("own", "Ye are not your own", "ye are not your own"))
add("1 Corinthians", 10, 13, ["courage", "faith", "character"], ("temptation", "There hath no temptation taken you but such as is common", "no temptation taken you"), ("escape", "God will with the temptation also make a way to escape", "way to escape"))
add("1 Corinthians", 13, 13, ["love", "faith"], ("abide", "And now abideth faith, hope, charity, these three", "faith hope charity"), ("greatest", "The greatest of these is charity", "greatest of these is charity"))
add("1 Corinthians", 15, 3, ["christ", "salvation", "scripture"], ("died", "Christ died for our sins according to the scriptures", "christ died for our sins"), ("scriptures", "According to the scriptures", "according to the scriptures"))
add("1 Corinthians", 15, 22, ["christ", "eternity", "salvation"], ("adam", "In Adam all die", "in adam all die"), ("christ", "In Christ shall all be made alive", "in christ shall all be made alive"))
add("2 Corinthians", 1, 3, ["character", "love", "courage"], ("comfort", "The Father of mercies, and the God of all comfort", "god of all comfort"), ("mercies", "The Father of mercies", "father of mercies"))
add("2 Corinthians", 5, 21, ["christ", "salvation", "grace"], ("sin", "He hath made him to be sin for us", "made him to be sin for us"), ("righteousness", "That we might be made the righteousness of God in him", "righteousness of god in him"))
add("2 Corinthians", 12, 9, ["grace", "courage"], ("grace", "My grace is sufficient for thee", "my grace is sufficient"), ("strength", "My strength is made perfect in weakness", "strength is made perfect in weakness"))
add("Galatians", 2, 20, ["christ", "faith", "salvation"], ("crucified", "I am crucified with Christ", "i am crucified with christ"), ("faith", "I live by the faith of the Son of God, who loved me", "faith of the son of god"))
add("Galatians", 3, 26, ["faith", "salvation", "church"], ("children", "Ye are all the children of God by faith", "children of god by faith"), ("christ", "By faith in Christ Jesus", "faith in christ jesus"))
add("Galatians", 5, 1, ["grace", "courage"], ("liberty", "Stand fast therefore in the liberty wherewith Christ hath made us free", "liberty wherewith christ hath made us free"), ("yoke", "Be not entangled again with the yoke of bondage", "yoke of bondage"))
add("Galatians", 5, 22, ["spirit", "love"], ("fruit", "The fruit of the Spirit is love, joy, peace", "fruit of the spirit is love"), ("peace", "Love, joy, peace, longsuffering, gentleness, goodness, faith", "joy peace"))
add("Galatians", 6, 9, ["courage", "faith"], ("weary", "Let us not be weary in well doing", "not be weary in well doing"), ("reap", "In due season we shall reap, if we faint not", "we shall reap"))
add("Ephesians", 1, 7, ["salvation", "grace", "christ"], ("redemption", "We have redemption through his blood", "redemption through his blood"), ("forgiveness", "The forgiveness of sins, according to the riches of his grace", "forgiveness of sins"))
add("Ephesians", 2, 10, ["grace", "church"], ("workmanship", "We are his workmanship, created in Christ Jesus", "we are his workmanship"), ("works", "Unto good works, which God hath before ordained", "unto good works"))
add("Ephesians", 4, 32, ["love", "church", "grace"], ("kind", "Be ye kind one to another, tenderhearted", "be ye kind one to another"), ("forgiving", "Forgiving one another, even as God for Christ's sake hath forgiven you", "forgiving one another"))
add("Ephesians", 6, 10, ["courage", "faith"], ("strong", "Be strong in the Lord, and in the power of his might", "be strong in the lord"), ("might", "In the power of his might", "power of his might"))
add("Philippians", 1, 6, ["faith", "character", "salvation"], ("begun", "He which hath begun a good work in you will perform it", "begun a good work in you"), ("day", "Until the day of Jesus Christ", "day of jesus christ"))
add("Philippians", 2, 10, ["christ", "eternity"], ("bow", "At the name of Jesus every knee should bow", "at the name of jesus every knee"), ("heaven", "Of things in heaven, and things in earth", "things in heaven"))
add("Philippians", 4, 6, ["prayer", "courage"], ("careful", "Be careful for nothing", "be careful for nothing"), ("requests", "In every thing by prayer and supplication let your requests be made known", "by prayer and supplication"))
add("Philippians", 4, 7, ["prayer", "courage"], ("peace", "The peace of God, which passeth all understanding, shall keep your hearts", "peace of god which passeth all understanding"), ("minds", "Shall keep your hearts and minds through Christ Jesus", "hearts and minds"))
add("Philippians", 4, 19, ["faith", "character", "grace"], ("supply", "My God shall supply all your need", "god shall supply all your need"), ("riches", "According to his riches in glory by Christ Jesus", "riches in glory"))
add("Colossians", 1, 16, ["creation", "christ"], ("created", "By him were all things created", "by him were all things created"), ("for", "All things were created by him, and for him", "created by him and for him"))
add("Colossians", 3, 2, ["wisdom", "eternity"], ("affection", "Set your affection on things above", "set your affection on things above"), ("earth", "Not on things on the earth", "not on things on the earth"))
add("Colossians", 3, 23, ["wisdom", "faith"], ("heartily", "Whatsoever ye do, do it heartily, as to the Lord", "do it heartily as to the lord"), ("men", "And not unto men", "not unto men"))
add("1 Thessalonians", 4, 16, ["eternity", "christ"], ("descend", "The Lord himself shall descend from heaven", "lord himself shall descend"), ("trump", "With the trump of God", "trump of god"))
add("1 Thessalonians", 5, 16, ["prayer", "courage"], ("rejoice", "Rejoice evermore", "rejoice evermore"))
add("1 Thessalonians", 5, 17, ["prayer"], ("pray", "Pray without ceasing", "pray without ceasing"))
add("1 Thessalonians", 5, 18, ["prayer", "faith"], ("thanks", "In every thing give thanks", "in every thing give thanks"), ("will", "For this is the will of God in Christ Jesus", "will of god in christ jesus"))
add("2 Thessalonians", 3, 3, ["character", "courage"], ("faithful", "The Lord is faithful, who shall stablish you", "lord is faithful"), ("evil", "And keep you from evil", "keep you from evil"))
add("2 Thessalonians", 3, 13, ["courage", "wisdom"], ("weary", "Be not weary in well doing", "be not weary in well doing"))
add("2 Thessalonians", 2, 16, ["love", "eternity", "grace"], ("loved", "God, even our Father, which hath loved us", "which hath loved us"), ("comfort", "Everlasting consolation and good hope through grace", "everlasting consolation"))
add("1 Timothy", 1, 15, ["salvation", "christ"], ("faithful", "This is a faithful saying, and worthy of all acceptation", "faithful saying"), ("sinners", "Christ Jesus came into the world to save sinners", "came into the world to save sinners"))
add("1 Timothy", 2, 5, ["christ", "salvation"], ("one", "There is one God, and one mediator", "one god and one mediator"), ("mediator", "The man Christ Jesus", "man christ jesus"))
add("1 Timothy", 4, 12, ["courage", "church"], ("youth", "Let no man despise thy youth", "let no man despise thy youth"), ("example", "Be thou an example of the believers", "example of the believers"))
add("2 Timothy", 1, 7, ["courage", "spirit"], ("fear", "God hath not given us the spirit of fear", "not given us the spirit of fear"), ("power", "But of power, and of love, and of a sound mind", "power and of love and of a sound mind"))
add("2 Timothy", 2, 15, ["scripture", "wisdom"], ("study", "Study to shew thyself approved unto God", "study to shew thyself approved"), ("word", "Rightly dividing the word of truth", "rightly dividing the word of truth"))
add("2 Timothy", 4, 7, ["faith", "courage"], ("fought", "I have fought a good fight", "fought a good fight"), ("faith", "I have kept the faith", "i have kept the faith"))
add("Titus", 2, 11, ["grace", "salvation"], ("grace", "The grace of God that bringeth salvation hath appeared to all men", "grace of god that bringeth salvation"), ("appeared", "Hath appeared to all men", "appeared to all men"))
add("Titus", 2, 13, ["eternity", "christ"], ("hope", "Looking for that blessed hope", "looking for that blessed hope"), ("appearing", "The glorious appearing of the great God and our Saviour Jesus Christ", "glorious appearing"))
add("Titus", 3, 5, ["salvation", "grace", "spirit"], ("works", "Not by works of righteousness which we have done", "not by works of righteousness"), ("mercy", "But according to his mercy he saved us", "according to his mercy he saved us"))
add("Philemon", 1, 4, ["prayer", "love"], ("thank", "I thank my God, making mention of thee always in my prayers", "i thank my god"), ("prayers", "Always in my prayers", "in my prayers"))
add("Philemon", 1, 6, ["faith", "church"], ("faith", "The communication of thy faith may become effectual", "communication of thy faith"), ("good", "By the acknowledging of every good thing which is in you", "every good thing"))
# --- General epistles ---
add("Hebrews", 4, 12, ["scripture", "character"], ("quick", "The word of God is quick, and powerful", "word of god is quick"), ("discerner", "A discerner of the thoughts and intents of the heart", "discerner of the thoughts"))
add("Hebrews", 4, 16, ["prayer", "grace", "courage"], ("boldly", "Let us therefore come boldly unto the throne of grace", "come boldly unto the throne of grace"), ("mercy", "That we may obtain mercy, and find grace to help", "obtain mercy and find grace"))
add("Hebrews", 11, 6, ["faith"], ("impossible", "Without faith it is impossible to please him", "without faith it is impossible"), ("rewarder", "He is a rewarder of them that diligently seek him", "rewarder of them that diligently seek"))
add("Hebrews", 12, 2, ["faith", "christ"], ("looking", "Looking unto Jesus the author and finisher of our faith", "looking unto jesus"), ("cross", "Who for the joy that was set before him endured the cross", "endured the cross"))
add("Hebrews", 13, 5, ["courage", "character"], ("content", "Be content with such things as ye have", "be content"), ("leave", "I will never leave thee, nor forsake thee", "never leave thee nor forsake"))
add("Hebrews", 13, 8, ["christ", "character"], ("same", "Jesus Christ the same yesterday, and to day, and for ever", "jesus christ the same"), ("yesterday", "Yesterday, and to day, and for ever", "yesterday and to day and for ever"))
add("James", 1, 17, ["character", "creation"], ("gift", "Every good gift and every perfect gift is from above", "every good gift"), ("shadow", "With whom is no variableness, neither shadow of turning", "no variableness neither shadow of turning"))
add("James", 1, 22, ["scripture", "wisdom"], ("doers", "Be ye doers of the word, and not hearers only", "doers of the word"), ("hearers", "And not hearers only", "not hearers only"))
add("James", 4, 7, ["courage", "faith"], ("submit", "Submit yourselves therefore to God", "submit yourselves therefore to god"), ("resist", "Resist the devil, and he will flee from you", "resist the devil"))
add("James", 5, 16, ["prayer", "church", "repentance"], ("confess", "Confess your faults one to another, and pray one for another", "confess your faults"), ("effectual", "The effectual fervent prayer of a righteous man availeth much", "effectual fervent prayer"))
add("1 Peter", 1, 3, ["salvation", "eternity", "character"], ("begotten", "Hath begotten us again unto a lively hope", "begotten us again unto a lively hope"), ("resurrection", "By the resurrection of Jesus Christ from the dead", "resurrection of jesus christ"))
add("1 Peter", 2, 9, ["church", "israel", "character"], ("chosen", "Ye are a chosen generation, a royal priesthood", "chosen generation a royal priesthood"), ("praises", "That ye should shew forth the praises of him", "shew forth the praises"))
add("1 Peter", 3, 15, ["faith", "courage", "church"], ("ready", "Be ready always to give an answer", "be ready always to give an answer"), ("hope", "A reason of the hope that is in you", "hope that is in you"))
add("1 Peter", 5, 7, ["prayer", "courage", "love"], ("casting", "Casting all your care upon him", "casting all your care upon him"), ("careth", "For he careth for you", "he careth for you"))
add("2 Peter", 1, 21, ["scripture", "spirit"], ("prophecy", "Prophecy came not in old time by the will of man", "prophecy came not"), ("holy", "Holy men of God spake as they were moved by the Holy Ghost", "moved by the holy ghost"))
add("2 Peter", 3, 9, ["character", "repentance", "salvation"], ("slack", "The Lord is not slack concerning his promise", "lord is not slack"), ("repentance", "Not willing that any should perish, but that all should come to repentance", "all should come to repentance"))
add("2 Peter", 3, 18, ["grace", "wisdom", "christ"], ("grow", "Grow in grace, and in the knowledge of our Lord", "grow in grace"), ("knowledge", "And in the knowledge of our Lord and Saviour Jesus Christ", "knowledge of our lord"))
add("1 John", 3, 1, ["love", "church"], ("manner", "Behold, what manner of love the Father hath bestowed upon us", "what manner of love"), ("sons", "That we should be called the sons of God", "called the sons of god"))
add("1 John", 4, 8, ["love", "character"], ("love", "He that loveth not knoweth not God", "loveth not knoweth not god"), ("god", "For God is love", "god is love"))
add("1 John", 4, 19, ["love"], ("love", "We love him, because he first loved us", "we love him because he first loved us"), ("first", "He first loved us", "first loved us"))
add("1 John", 5, 13, ["salvation", "faith", "scripture"], ("know", "That ye may know that ye have eternal life", "know that ye have eternal life"), ("believe", "Unto you that believe on the name of the Son of God", "believe on the name of the son"))
add("2 John", 1, 6, ["love", "wisdom"], ("love", "This is love, that we walk after his commandments", "this is love that we walk"), ("commandments", "Walk after his commandments", "walk after his commandments"))
add("2 John", 1, 9, ["christ", "scripture"], ("abideth", "He that abideth in the doctrine of Christ", "abideth in the doctrine of christ"), ("both", "He hath both the Father and the Son", "both the father and the son"))
add("3 John", 1, 2, ["prayer", "love"], ("wish", "I wish above all things that thou mayest prosper and be in health", "prosper and be in health"), ("soul", "Even as thy soul prospereth", "thy soul prospereth"))
add("3 John", 1, 4, ["church", "love"], ("joy", "I have no greater joy than to hear that my children walk in truth", "no greater joy"), ("truth", "That my children walk in truth", "walk in truth"))
add("Jude", 1, 3, ["faith", "church"], ("contend", "Earnestly contend for the faith", "earnestly contend for the faith"), ("once", "The faith which was once delivered unto the saints", "once delivered unto the saints"))
add("Jude", 1, 24, ["salvation", "eternity", "character"], ("keep", "Unto him that is able to keep you from falling", "able to keep you from falling"), ("joy", "To present you faultless before the presence of his glory with exceeding joy", "present you faultless"))
# --- Revelation ---
add("Revelation", 1, 7, ["eternity", "christ"], ("cometh", "Behold, he cometh with clouds", "he cometh with clouds"), ("see", "Every eye shall see him", "every eye shall see him"))
add("Revelation", 1, 8, ["character", "christ", "eternity"], ("alpha", "I am Alpha and Omega, the beginning and the ending", "i am alpha and omega"), ("almighty", "Which is, and which was, and which is to come, the Almighty", "which is to come the almighty"))
add("Revelation", 3, 20, ["christ", "salvation"], ("door", "I stand at the door, and knock", "i stand at the door and knock"), ("sup", "If any man hear my voice, and open the door, I will come in", "open the door i will come in"))
add("Revelation", 4, 11, ["creation", "character"], ("worthy", "Thou art worthy, O Lord, to receive glory", "thou art worthy o lord"), ("created", "For thou hast created all things", "thou hast created all things"))
add("Revelation", 21, 4, ["eternity", "love", "character"], ("tears", "God shall wipe away all tears from their eyes", "wipe away all tears"), ("death", "There shall be no more death, neither sorrow, nor crying", "no more death"))
add("Revelation", 22, 13, ["christ", "eternity", "character"], ("alpha", "I am Alpha and Omega, the beginning and the end", "i am alpha and omega"), ("first", "The first and the last", "the first and the last"))
add("Revelation", 22, 20, ["eternity", "christ", "prayer"], ("quickly", "Surely I come quickly", "surely i come quickly"), ("amen", "Amen. Even so, come, Lord Jesus", "even so come lord jesus"))

# Metadata for verses already shipped in verses.json. Text and ideas stay as authored.
EXISTING = {
    "Genesis 1:1": ("genesis", "Genesis", "law", ["creation", "character"]),
    "Joshua 1:9": ("joshua", "Joshua", "history", ["courage", "faith"]),
    "Psalm 23:1": ("psalm", "Psalm", "wisdom", ["faith", "character", "courage"]),
    "Psalm 32:7": ("psalm", "Psalm", "wisdom", ["courage", "faith"]),
    "Psalm 46:10": ("psalm", "Psalm", "wisdom", ["faith", "character"]),
    "Psalm 56:3": ("psalm", "Psalm", "wisdom", ["courage", "faith"]),
    "Psalm 119:11": ("psalm", "Psalm", "wisdom", ["scripture", "repentance"]),
    "Psalm 119:105": ("psalm", "Psalm", "wisdom", ["scripture", "wisdom"]),
    "Proverbs 3:5-6": ("proverbs", "Proverbs", "wisdom", ["faith", "wisdom"]),
    "Isaiah 40:31": ("isaiah", "Isaiah", "major-prophets", ["faith", "courage"]),
    "Isaiah 41:10": ("isaiah", "Isaiah", "major-prophets", ["courage", "character"]),
    "Jeremiah 29:11": ("jeremiah", "Jeremiah", "major-prophets", ["faith", "character", "israel"]),
    "Micah 6:8": ("micah", "Micah", "minor-prophets", ["wisdom", "love"]),
    "Matthew 5:16": ("matthew", "Matthew", "gospels", ["church", "love"]),
    "Matthew 6:33": ("matthew", "Matthew", "gospels", ["faith", "wisdom"]),
    "Matthew 11:28": ("matthew", "Matthew", "gospels", ["christ", "courage", "salvation"]),
    "Matthew 28:19": ("matthew", "Matthew", "gospels", ["church", "christ"]),
    "John 1:1": ("john", "John", "gospels", ["christ", "creation", "character"]),
    "John 3:16": ("john", "John", "gospels", ["salvation", "love", "christ", "eternity"]),
    "John 14:6": ("john", "John", "gospels", ["christ", "salvation"]),
    "Romans 3:23": ("romans", "Romans", "pauline", ["repentance", "salvation"]),
    "Romans 5:8": ("romans", "Romans", "pauline", ["love", "christ", "salvation"]),
    "Romans 6:23": ("romans", "Romans", "pauline", ["salvation", "grace", "repentance"]),
    "Romans 8:28": ("romans", "Romans", "pauline", ["faith", "love", "character"]),
    "2 Corinthians 5:17": ("2-corinthians", "2 Corinthians", "pauline", ["salvation", "christ"]),
    "Ephesians 2:8-9": ("ephesians", "Ephesians", "pauline", ["grace", "salvation", "faith"]),
    "Philippians 4:13": ("philippians", "Philippians", "pauline", ["courage", "christ", "faith"]),
    "2 Timothy 3:16": ("2-timothy", "2 Timothy", "pauline", ["scripture", "wisdom"]),
    "Hebrews 11:1": ("hebrews", "Hebrews", "general", ["faith"]),
    "James 1:5": ("james", "James", "general", ["wisdom", "prayer"]),
    "1 John 1:9": ("1-john", "1 John", "general", ["repentance", "character", "salvation"]),
}


def main() -> None:
    corpus = json.loads(CORPUS.read_text())
    by_name = {book["name"]: book for book in corpus}
    errors: list[str] = []
    built: dict[str, list[dict]] = defaultdict(list)
    seen_refs: set[str] = set()

    for book_name, chapter, verse, topics, *ideas in [(r[0], r[1], r[2], r[3], *r[4]) for r in ROWS]:
        book = by_name[book_name]
        raw = book["chapters"][chapter - 1][verse - 1]
        text = clean(raw)
        reference = f"{cite(book_name)} {chapter}:{verse}"
        if reference in seen_refs:
            errors.append(f"duplicate row {reference}")
            continue
        seen_refs.add(reference)
        bag = tokens(text)
        idea_objs = []
        for idea_id, label, anchors in ideas:
            words = anchors.split()
            missing = [word for word in words if word not in bag]
            if missing:
                errors.append(f"{reference}: missing {missing} in {text}")
            idea_objs.append(
                {
                    "id": idea_id,
                    "label": label,
                    "weight": 1,
                    "required": True,
                    "phrases": [words],
                }
            )
        if len(idea_objs) < 2 and book_name not in SHORT and reference not in ("1 Thessalonians 5:16", "1 Thessalonians 5:17"):
            # A few one-line commands are allowed to carry two ideas only when authored.
            pass
        if len(idea_objs) < 1:
            errors.append(f"{reference}: no ideas")
        bid = book_id(book_name)
        section = section_of(book_name)
        first = idea_objs[0]["label"]
        second = idea_objs[-1]["label"]
        clues = [
            f"A {cite(book_name)} line: {first[0].lower()}{first[1:]}.",
            second if second.endswith(".") else second + ".",
        ]
        built[section].append(
            {
                "id": reference.lower().replace(" ", "-").replace(":", "-"),
                "reference": reference,
                "text": text,
                "bookId": bid,
                "book": cite(book_name),
                "section": section,
                "topics": topics,
                "clues": clues,
                "ideas": idea_objs,
            }
        )

    existing = json.loads(VERSES_PATH.read_text())
    patched = 0
    for verse in existing["verses"]:
        meta = EXISTING.get(verse["reference"])
        if not meta:
            errors.append(f"no metadata for existing {verse['reference']}")
            continue
        bid, book, section, topics = meta
        verse["bookId"] = bid
        verse["book"] = book
        verse["section"] = section
        verse["topics"] = topics
        patched += 1

    # Drop generated rows that duplicate an existing reference.
    existing_refs = {verse["reference"] for verse in existing["verses"]}
    for section, verses in list(built.items()):
        built[section] = [verse for verse in verses if verse["reference"] not in existing_refs]

    all_new = [verse for verses in built.values() for verse in verses]
    all_verses = existing["verses"] + all_new
    by_book = defaultdict(int)
    by_topic = defaultdict(int)
    for verse in all_verses:
        by_book[verse["book"]] += 1
        for topic in verse["topics"]:
            by_topic[topic] += 1

    for sid, books in BOOKS.items():
        for name in books:
            shown = cite(name)
            count = by_book[shown]
            minimum = 2 if name in SHORT else 5 if name in MAJOR else 3
            if count < minimum:
                errors.append(f"{shown} has {count}, needs {minimum}")
    for sid, _n, _c, _b, _color in SHRINES:
        if by_topic[sid] < 8:
            errors.append(f"topic {sid} has {by_topic[sid]}")

    if errors:
        print(f"{len(errors)} problems")
        for error in errors[:80]:
            print(" -", error)
        raise SystemExit(1)

    CANON.mkdir(parents=True, exist_ok=True)
    for section, verses in built.items():
        pack = {
            "id": f"kjv-{section}",
            "name": next(title for sid, title, _c, _b, _color in SECTIONS if sid == section),
            "translation": "KJV",
            "source": SOURCE,
            "verses": verses,
        }
        (CANON / f"{section}.json").write_text(json.dumps(pack, indent=2, ensure_ascii=False) + "\n")

    VERSES_PATH.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n")

    atlas = {
        "road": {
            "id": "long-road",
            "name": "The Long Road",
            "kicker": "Through the Bible",
            "blurb": "Walk the library in the order the stones were laid, from the first morning to the last sky.",
        },
        "shrinesMode": {
            "id": "shrines",
            "name": "The Shrines",
            "kicker": "Topical roads",
            "blurb": "Each shrine gathers verses on one great subject. The wording is still the King James line.",
        },
        "sections": [
            {
                "id": sid,
                "name": title,
                "canon": canon,
                "blurb": blurb,
                "color": color,
                "books": [{"id": book_id(name), "name": cite(name)} for name in BOOKS[sid]],
            }
            for sid, title, canon, blurb, color in SECTIONS
        ],
        "shrines": [
            {"id": sid, "name": name, "subject": subject, "blurb": blurb, "color": color}
            for sid, name, subject, blurb, color in SHRINES
        ],
    }
    ATLAS_PATH.write_text(json.dumps(atlas, indent=2, ensure_ascii=False) + "\n")

    print(f"patched {patched} existing, added {len(all_new)}, total {len(all_verses)}")
    print("books", len(by_book), "min", min(by_book.values()), "max", max(by_book.values()))
    for sid, _n, _s, _b, _c in SHRINES:
        print(f"  {sid:12} {by_topic[sid]}")


if __name__ == "__main__":
    main()
