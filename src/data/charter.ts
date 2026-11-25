import raw from "./charter-atlas.json";

export type CharterSection = { id: string; name: string; blurb: string };
export type CharterDocument = {
  id: string;
  name: string;
  work: string;
  blurb: string;
  sections: CharterSection[];
};

type CharterAtlas = {
  mode: { id: string; name: string; kicker: string; blurb: string };
  documents: CharterDocument[];
};

export const charterAtlas = raw as CharterAtlas;

export function charterDocument(id: string): CharterDocument | undefined {
  return charterAtlas.documents.find((document) => document.id === id);
}

export function charterSection(id: string): { document: CharterDocument; section: CharterSection } | undefined {
  for (const document of charterAtlas.documents) {
    const section = document.sections.find((item) => item.id === id);
    if (section) return { document, section };
  }
  return undefined;
}
