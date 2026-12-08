import { useState } from "react";
import { useI18n } from "../i18n/context.tsx";
import type { HardScript } from "../scoring/scripts.ts";

const GREEK = ["α","β","γ","δ","ε","ζ","η","θ","ι","κ","λ","μ","ν","ξ","ο","π","ρ","σ","ς","τ","υ","φ","χ","ψ","ω"];
const HEBREW = ["א","ב","ג","ד","ה","ו","ז","ח","ט","י","כ","ך","ל","מ","ם","נ","ן","ס","ע","פ","ף","צ","ץ","ק","ר","ש","ת"];
const NIQQUD = ["ַ","ָ","ֵ","ֶ","ִ","ֹ","ֻ","ּ","ְ","ְ"];
const MARKS = [
  { label: "´", char: "\u0301" },
  { label: "`", char: "\u0300" },
  { label: "˜", char: "\u0342" },
  { label: "᾿", char: "\u0313" },
  { label: "῾", char: "\u0314" },
  { label: "ͺ", char: "\u0345" },
  { label: "¨", char: "\u0308" },
];

type Props = {
  script: HardScript;
  onInsert: (text: string) => void;
  onBackspace: () => void;
};

/** On-screen letters for a phone that has no Greek or Hebrew keyboard. */
export function ScriptKeyboard({ script, onInsert, onBackspace }: Props) {
  const { t } = useI18n();
  const [polytonic, setPolytonic] = useState(script === "greek");
  const [vowels, setVowels] = useState(false);
  const [upper, setUpper] = useState(false);
  if (script === "latin") return null;
  const letters = script === "greek" ? GREEK : HEBREW;

  return (
    <div className="script-keys" dir={script === "hebrew" ? "rtl" : "ltr"} data-script={script}>
      <div className="script-keys-row">
        {script === "greek" && (
          <button type="button" className={polytonic ? "key is-on" : "key"} onClick={() => setPolytonic((on) => !on)}>
            {polytonic ? t("keys.polytonic") : t("keys.plain")}
          </button>
        )}
        {script === "hebrew" && (
          <button type="button" className={vowels ? "key is-on" : "key"} onClick={() => setVowels((on) => !on)}>
            {vowels ? t("keys.vowelsOn") : t("keys.vowels")}
          </button>
        )}
        {script === "greek" && (
          <button type="button" className={upper ? "key is-on" : "key"} onClick={() => setUpper((on) => !on)}>
            {t("keys.capitals")}
          </button>
        )}
        <button type="button" className="key" onClick={() => onInsert(" ")}>{t("keys.space")}</button>
        <button type="button" className="key" onClick={onBackspace}>{t("keys.delete")}</button>
      </div>
      <div className="script-keys-grid">
        {letters.map((letter) => (
          <button key={letter} type="button" className="key" onClick={() => onInsert(upper ? letter.toUpperCase() : letter)}>
            {upper ? letter.toUpperCase() : letter}
          </button>
        ))}
      </div>
      {script === "greek" && polytonic && (
        <div className="script-keys-row">
          {MARKS.map((mark) => (
            <button key={mark.char} type="button" className="key" onClick={() => onInsert(mark.char)} aria-label={t("keys.greekMark")}>
              {mark.label}
            </button>
          ))}
        </div>
      )}
      {script === "hebrew" && vowels && (
        <div className="script-keys-row">
          {NIQQUD.filter((mark, index, all) => all.indexOf(mark) === index).map((mark) => (
            <button key={mark} type="button" className="key" onClick={() => onInsert(mark)} aria-label={t("keys.vowel")}>
              {"א" + mark}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
