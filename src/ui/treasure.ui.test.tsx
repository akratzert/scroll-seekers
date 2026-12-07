// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { emptyAwards } from "../game/awards.ts";
import { emptyProgress } from "../game/mastery.ts";
import { emptyScrolls } from "../game/scrolls.ts";
import { treasureById, type TreasureRarity } from "../game/treasures.ts";
import { FindOverlay } from "./FindOverlay.tsx";
import { ProfileScreen } from "./ProfileScreen.tsx";

const FINDS: Record<TreasureRarity, { id: string; line: string; title: string }> = {
  common: { id: "shekel", line: "You found a common treasure!", title: "A common treasure" },
  uncommon: { id: "drachma", line: "You found an uncommon treasure!", title: "An uncommon treasure" },
  rare: { id: "ophir", line: "You found a rare treasure!", title: "A rare treasure" },
  priceless: { id: "pearl", line: "You found a priceless treasure!", title: "A priceless treasure" },
};

describe("treasure rarity", () => {
  afterEach(() => {
    cleanup();
  });

  it.each(Object.entries(FINDS) as [TreasureRarity, (typeof FINDS)[TreasureRarity]][])(
    "announces a %s treasure by name",
    (rarity, sample) => {
      const treasure = treasureById(sample.id);
      expect(treasure?.rarity).toBe(rarity);
      render(<FindOverlay notice={{ type: "treasure", treasure: treasure! }} onClose={() => undefined} />);
      const announcement = screen.getByText(sample.line);
      expect(announcement).toHaveClass(`rarity-${rarity}`);
      expect(screen.getByRole("heading", { name: treasure!.name })).toBeInTheDocument();
    },
  );

  it("shows every found rarity in words on the collection", () => {
    render(
      <ProfileScreen
        progress={emptyProgress()}
        awards={emptyAwards()}
        treasures={{ counts: { shekel: 1, drachma: 1, ophir: 1, pearl: 1 } }}
        scrolls={emptyScrolls()}
        onBack={() => undefined}
        onRelics={() => undefined}
      />,
    );
    for (const sample of Object.values(FINDS)) {
      expect(screen.getByText(sample.title)).toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { level: 1, name: "What you carry" })).toBeInTheDocument();
    expect(screen.getByText("The Pearl of Great Price")).toBeInTheDocument();
  });
});
