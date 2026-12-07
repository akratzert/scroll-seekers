export type Settings = {
  /** Off until a player asks to see the deuterocanonical books. */
  showDeuterocanon: boolean;
};

export function defaultSettings(): Settings {
  return { showDeuterocanon: false };
}
