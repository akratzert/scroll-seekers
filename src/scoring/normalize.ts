const CONTRACTIONS: Record<string, string> = {
  "won't": "will not",
  "can't": "cannot",
  "don't": "do not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "hasn't": "has not",
  "haven't": "have not",
  "hadn't": "had not",
  "doesn't": "does not",
  "didn't": "did not",
  "couldn't": "could not",
  "shouldn't": "should not",
  "wouldn't": "would not",
  "mustn't": "must not",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "what's": "what is",
  "let's": "let us",
  "i'm": "i am",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "i've": "i have",
  "you've": "you have",
  "we've": "we have",
  "they've": "they have",
  "i'll": "i will",
  "you'll": "you will",
  "he'll": "he will",
  "she'll": "she will",
  "we'll": "we will",
  "they'll": "they will",
  "i'd": "i would",
  "you'd": "you would",
  "he'd": "he would",
  "she'd": "she would",
  "we'd": "we would",
  "they'd": "they would",
  "he's": "he is",
  "she's": "she is",
  "who's": "who is",
  "ain't": "is not",
};

const WHOLE: Record<string, string> = {
  thou: "you",
  thee: "you",
  ye: "you",
  thy: "your",
  thine: "your",
  thyself: "yourself",
  art: "are",
  hast: "have",
  hath: "has",
  doth: "does",
  dost: "do",
  shalt: "shall",
  wilt: "will",
  saith: "says",
  unto: "to",
  wast: "were",
  wert: "were",
  whosoever: "whoever",
  whoso: "whoever",
  whatsoever: "whatever",
  whithersoever: "wherever",
  doeth: "does",
  goeth: "goes",
  cometh: "comes",
  shewed: "showed",
  sheweth: "shows",
  shew: "show",
  labour: "labor",
  laboured: "labored",
  labouring: "laboring",
  honour: "honor",
  favour: "favor",
  neighbour: "neighbor",
  spake: "spoke",
  mine: "my",
  o: "oh",
  yea: "yes",
  nay: "no",
};

/** Second-person KJV verbs whose -est ending drops to the modern base. */
const SECOND_PERSON = new Set([
  "goest",
  "doest",
  "lovest",
  "believest",
  "walkest",
  "knowest",
  "seest",
  "comest",
  "givest",
  "makest",
  "takest",
  "sayest",
  "thinkest",
  "fearest",
  "trustest",
  "hearest",
  "dwellest",
  "standest",
  "seekest",
  "findest",
  "callest",
  "wantest",
  "keepest",
  "leadest",
  "guidest",
  "savest",
  "liest",
  "abidest",
  "bringest",
  "carriest",
  "fallest",
  "followest",
  "helpest",
  "hidest",
  "holdest",
  "judgest",
  "leavest",
  "livest",
  "lookest",
  "openest",
  "passest",
  "praisest",
  "remainest",
  "runnest",
  "sendest",
  "showest",
  "shewest",
  "speakest",
  "teachest",
  "tellest",
  "turnest",
  "waitest",
  "workest",
]);

const ETH_KEEP = new Set(["nazareth", "elizabeth", "bethel"]);

const AMBIGUOUS: Array<[string, string]> = [
  ["world", "word"],
  ["life", "live"],
  ["son", "sin"],
  ["god", "good"],
  ["not", "nor"],
  ["not", "now"],
  ["peace", "piece"],
  ["heart", "earth"],
  ["fear", "hear"],
  ["thee", "the"],
  ["thy", "they"],
];

export function isAmbiguous(a: string, b: string): boolean {
  return AMBIGUOUS.some(
    ([left, right]) => (a === left && b === right) || (a === right && b === left),
  );
}

export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2]![j - 2]! + 1);
      }
      dp[i]![j] = best;
    }
  }
  return dp[m]![n]!;
}

export function fuzzyEqual(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  if (a[0] !== b[0]) return false;
  if (isAmbiguous(a, b)) return false;
  const limit = Math.max(a.length, b.length) >= 10 ? 2 : 1;
  return editDistance(a, b) <= limit;
}

function inflection(a: string, b: string): boolean {
  if (isAmbiguous(a, b)) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 4) return false;
  if (!long.startsWith(short)) return false;
  return /^(?:e?d|es|s|ing)$/.test(long.slice(short.length));
}

export function isNegation(token: string): boolean {
  return (
    token === "not" ||
    token === "no" ||
    token === "never" ||
    token === "neither" ||
    token === "nor" ||
    token === "without" ||
    token === "cannot"
  );
}

/** True when two tokens should count as the same word. */
export function tokenHit(have: string, want: string): boolean {
  if (have === want) return true;
  if (want === "not" && isNegation(have)) return true;
  if (have === "not" && isNegation(want)) return true;
  if (isAmbiguous(have, want)) return false;
  if (inflection(have, want)) return true;
  return fuzzyEqual(have, want);
}

function expandContractions(lower: string): string {
  return lower.replace(/\b[a-z]+(?:'[a-z]+)+\b/g, (match) => {
    const known = CONTRACTIONS[match];
    if (known) return known;
    if (match.endsWith("'s")) return match.slice(0, -2);
    return match.replace(/'/g, "");
  });
}

function needsSilentE(stem: string): boolean {
  if (!stem || stem.endsWith("e")) return false;
  if (stem.endsWith("v")) return true;
  if (/[aeiou][bdfgkptz]$/.test(stem) && !/[aeiou]{2}[bdfgkptz]$/.test(stem)) return true;
  return false;
}

function restoreStem(stem: string): string {
  let next = stem;
  if (/(.)\1$/.test(next) && /[bcdfghjklmnpqrstvwxyz]{2}$/.test(next)) {
    next = next.slice(0, -1);
  }
  if (needsSilentE(next)) next += "e";
  return next;
}

function thirdPerson(stem: string): string {
  if (stem.endsWith("e")) return `${stem.slice(0, -1)}es`;
  if (/[^aeiou]y$/.test(stem)) return `${stem.slice(0, -1)}ies`;
  if (/(?:s|x|z|ch|sh)$/.test(stem)) return `${stem}es`;
  return `${stem}s`;
}

export function modernizeToken(word: string): string {
  const mapped = WHOLE[word];
  if (mapped) return mapped;
  if (SECOND_PERSON.has(word)) return restoreStem(word.slice(0, -3));
  if (word.endsWith("eth") && word.length > 4 && !ETH_KEEP.has(word)) {
    return thirdPerson(restoreStem(word.slice(0, -3)));
  }
  return word;
}

/**
 * Case, punctuation, contractions, and archaic KJV forms land on one line.
 * "Thou art" and "You are" both become "you are". "don't" becomes "do not".
 */
export function normalize(input: string): string {
  let text = input.toLowerCase().replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
  text = expandContractions(text);
  text = text.replace(/[^a-z0-9\s']/g, " ").replace(/'/g, " ");
  const tokens = text
    .split(/\s+/)
    .map((token) => modernizeToken(token))
    .filter(Boolean);
  return tokens.join(" ");
}

export function tokensOf(normalized: string): string[] {
  return normalized.split(" ").filter(Boolean);
}

/** Words as carved, with edge punctuation removed and internal apostrophes kept. */
export function displayWords(text: string): string[] {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .split(/\s+/)
    .map((word) => word.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ""))
    .filter(Boolean);
}

export function snippetOf(text: string, count = 12): string {
  const words = displayWords(text);
  if (words.length <= count) return words.join(" ");
  return `${words.slice(0, count).join(" ")}…`;
}
