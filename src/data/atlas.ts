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
