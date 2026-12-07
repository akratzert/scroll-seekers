/**
 * Spanish normalization for the meaning judge.
 * Accents are optional, ñ and ü fold to n and u, and ¿ ¡ are ignored.
 * vosotros/ustedes and os/les land on one form, the way "Thou art" and "You are" do in English.
 */

const PRONOUNS: Record<string, string> = {
  vosotros: "ustedes",
  vosotras: "ustedes",
  os: "les",
  vuestro: "su",
  vuestra: "su",
  vuestros: "su",
  vuestras: "su",
};

/** Folded Spanish token → English idea token, so a Spanish answer can meet an English phrase. */
const LEMMA: Record<string, string> = {
  dios: "god",
  senor: "lord",
  jesus: "jesus",
  cristo: "christ",
  mundo: "world",
  amo: "love",
  ama: "love",
  amaba: "love",
  amado: "love",
  amor: "love",
  dio: "gave",
  dado: "given",
  da: "give",
  hijo: "son",
  unigenito: "only",
  unico: "only",
  cree: "believe",
  creer: "believe",
  creyo: "believe",
  creyere: "believe",
  pierda: "perish",
  perezca: "perish",
  perecer: "perish",
  vida: "life",
  eterna: "eternal",
  eterno: "eternal",
  sempiterna: "everlasting",
  no: "not",
  nunca: "never",
  jamas: "never",
  quien: "whoever",
  todo: "whoever",
  aquel: "whoever",
  aquelque: "whoever",
};

const ENDINGS = ["abamos", "aban", "abas", "aba", "aron", "aste", "amos", "ais", "ian", "ias", "ia", "ando", "iendo", "o"];

export function foldSpanish(input: string): string {
  return input
    .toLowerCase()
    .replace(/ñ/g, "n")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function stem(token: string): string {
  for (const ending of ENDINGS) {
    if (token.length - ending.length >= 2 && token.endsWith(ending)) return token.slice(0, -ending.length);
  }
  return token;
}

export function normalizeSpanish(input: string): string {
  const folded = foldSpanish(input).replace(/[¿¡]/g, " ");
  const rough = folded.replace(/[^a-z0-9\s']/g, " ").replace(/'/g, " ");
  const tokens = rough
    .split(/\s+/)
    .map((token) => PRONOUNS[token] ?? token)
    .filter(Boolean);
  return tokens.join(" ");
}

/** True when two Spanish tokens are the same word under archaic or modern endings. */
export function spanishTokenHit(have: string, want: string): boolean {
  const left = stem(foldSpanish(have));
  const right = stem(foldSpanish(want));
  return left === right && left.length >= 2;
}

export function spanishLemma(token: string): string {
  const folded = foldSpanish(token);
  if (LEMMA[folded]) return LEMMA[folded];
  const stemmed = stem(folded);
  if (LEMMA[stemmed]) return LEMMA[stemmed];
  return folded;
}
