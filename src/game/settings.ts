export type HardMode = "off" | "original" | "latin";

export type Settings = {
  /** Off until a player asks to see the deuterocanonical books. */
  showDeuterocanon: boolean;
  /** Off, Greek and Hebrew, or the Clementine Vulgate. */
  hardMode: HardMode;
};

export function defaultSettings(): Settings {
  return { showDeuterocanon: false, hardMode: "off" };
}

export function readHardMode(value: unknown): HardMode {
  return value === "original" || value === "latin" ? value : "off";
}
