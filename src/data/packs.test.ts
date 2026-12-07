import { afterEach, describe, expect, it, vi } from "vitest";
import { loadOptionalPacks } from "./packs.ts";

describe("optional packs", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not fetch packs that this build did not ship", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(loadOptionalPacks()).resolves.toEqual({ verses: [], content: null, note: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
