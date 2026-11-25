import raw from "./atlas.json";

export type AtlasBook = { id: string; name: string };
export type AtlasSection = {
  id: string;
  name: string;
  canon: string;
  blurb: string;
  color: string;
  books: AtlasBook[];
};
export type Shrine = {
  id: string;
  name: string;
  subject: string;
  blurb: string;
  color: string;
};

type AtlasFile = {
  road: { id: string; name: string; kicker: string; blurb: string };
  shrinesMode: { id: string; name: string; kicker: string; blurb: string };
  sections: AtlasSection[];
  shrines: Shrine[];
};

export const atlas = raw as AtlasFile;

export function sectionById(id: string): AtlasSection | undefined {
  return atlas.sections.find((section) => section.id === id);
}

export function bookById(id: string): { book: AtlasBook; section: AtlasSection } | undefined {
  for (const section of atlas.sections) {
    const book = section.books.find((item) => item.id === id);
    if (book) return { book, section };
  }
  return undefined;
}

export function shrineById(id: string): Shrine | undefined {
  return atlas.shrines.find((shrine) => shrine.id === id);
}

/** Shown only when the player asks for the deuterocanonical books. Not one of the 66. */
export const hiddenArchive: AtlasSection = {
  id: "deuterocanon",
  name: "The Hidden Archive",
  canon: "Deuterocanonical books (Catholic/Orthodox canon)",
  blurb: "Tobit, Judith, Wisdom, Sirach, Baruch with the Letter of Jeremiah, the books of Maccabees, and the Additions to Esther and Daniel. These books belong to the Catholic and Orthodox canons. They stay out of sight until you turn them on.",
  color: "#6e4a62",
  books: [
    { id: "tobit", name: "Tobit" },
    { id: "judith", name: "Judith" },
    { id: "wisdom-solomon", name: "Wisdom of Solomon" },
    { id: "sirach", name: "Sirach (Ecclesiasticus)" },
    { id: "baruch", name: "Baruch" },
    { id: "1-maccabees", name: "1 Maccabees" },
    { id: "2-maccabees", name: "2 Maccabees" },
    { id: "esther-additions", name: "Additions to Esther" },
    { id: "song-of-the-three", name: "Song of the Three" },
    { id: "susanna", name: "Susanna" },
    { id: "bel", name: "Bel and the Dragon" },
  ],
};

export function atlasStops(showDeuterocanon: boolean): AtlasSection[] {
  if (!showDeuterocanon) return atlas.sections;
  const stops: AtlasSection[] = [];
  for (const section of atlas.sections) {
    if (section.id === "gospels") stops.push(hiddenArchive);
    stops.push(section);
  }
  return stops;
}

export function findSection(id: string): AtlasSection | undefined {
  return id === hiddenArchive.id ? hiddenArchive : sectionById(id);
}

export function findBook(id: string): { book: AtlasBook; section: AtlasSection } | undefined {
  const protestant = bookById(id);
  if (protestant) return protestant;
  const book = hiddenArchive.books.find((item) => item.id === id);
  return book ? { book, section: hiddenArchive } : undefined;
}
