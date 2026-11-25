import { describe, expect, it } from "vitest";
import { readMigrated } from "./storage.ts";

describe("saved progress", () => {
  it("copies a Lintel key forward and leaves the old key in place", () => {
    const bag = new Map<string, string>([["lintel.progress.v1", "{\"verses\":{}}"]]);
    const store = {
      getItem: (key: string) => bag.get(key) ?? null,
      setItem: (key: string, value: string) => {
        bag.set(key, value);
      },
    };
    expect(readMigrated(store, "scrollseekers.progress.v1", ["lintel.progress.v1"])).toBe("{\"verses\":{}}");
    expect(bag.get("lintel.progress.v1")).toBe("{\"verses\":{}}");
    expect(bag.get("scrollseekers.progress.v1")).toBe("{\"verses\":{}}");
    bag.set("scrollseekers.progress.v1", "newer");
    expect(readMigrated(store, "scrollseekers.progress.v1", ["lintel.progress.v1"])).toBe("newer");
  });
});
