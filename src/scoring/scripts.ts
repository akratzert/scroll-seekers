/** Word-for-word folds for Hard Mode. Accents and final letters change; the words do not. */

const COMBINING = /[\u0300-\u036f]/g;

export type HardScript = "greek" | "hebrew" | "latin";

export function foldGreek(text: string): string {
  const stripped = text.normalize("NFD").replace(COMBINING, "").replace(/ς/g, "σ").replace(/Σ/g, "σ");
  return stripped
    .toLowerCase()
    .replace(/[.,;:··!?—“”"'()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const HEBREW_FINAL: Record<string, string> = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };

export function foldHebrew(text: string): string {
  const bare = text.replace(/[\u0591-\u05C7]/g, "");
  const medial = [...bare].map((ch) => HEBREW_FINAL[ch] ?? ch).join("");
  return medial
    .replace(/[.,;:!?־־—\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function foldLatin(text: string): string {
  const folded = text
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "oe")
    .replace(/[jv]/g, (ch) => (ch === "j" ? "i" : "u"))
    .replace(/[JV]/g, (ch) => (ch === "J" ? "i" : "u"));
  return folded
    .normalize("NFD")
    .replace(COMBINING, "")
    .toLowerCase()
    .replace(/[.,;:!?—“”"'()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function foldScript(script: HardScript, text: string): string {
  if (script === "greek") return foldGreek(text);
  if (script === "hebrew") return foldHebrew(text);
  return foldLatin(text);
}

export function scriptTokens(script: HardScript, text: string): string[] {
  return foldScript(script, text).split(" ").filter(Boolean);
}

function lcs(left: string[], right: string[]): number {
  const dp: number[][] = Array.from({ length: left.length + 1 }, () => new Array<number>(right.length + 1).fill(0));
  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      dp[i]![j] = left[i - 1] === right[j - 1] ? dp[i - 1]![j - 1]! + 1 : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
    }
  }
  return dp[left.length]![right.length]!;
}

/**
 * The same small allowance the meaning judge already uses for an exact line:
 * at most two token edits, and the two lines still mostly agree.
 * A swapped pair of words fits. A different sentence does not.
 */
export function minorWordSlip(left: string[], right: string[]): boolean {
  if (left.length === 0 || right.length === 0) return false;
  const shared = lcs(left, right);
  const edits = left.length + right.length - 2 * shared;
  const similarity = (2 * shared) / (left.length + right.length);
  return edits > 0 && edits <= 2 && similarity >= 0.8;
}
