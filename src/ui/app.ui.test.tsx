// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App.tsx";
import { displayWords } from "../scoring/normalize.ts";

function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

function heading(name: string | RegExp) {
  return screen.getByRole("heading", { name });
}

async function clickButton(user: UserEvent, name: string | RegExp) {
  await user.click(screen.getByRole("button", { name }));
}

async function openOptions(user: UserEvent) {
  await clickButton(user, "Options");
  expect(heading("Verses on the road")).toBeInTheDocument();
}

async function dismissNotices(user: UserEvent) {
  for (let guard = 0; guard < 6; guard += 1) {
    const carry = screen.queryByRole("button", { name: "Carry it onward" });
    if (!carry) return;
    await user.click(carry);
  }
}

async function startJohn(user: UserEvent, seed = "ui-door") {
  await clickButton(user, "Choose a road");
  await clickButton(user, /The Long Road/);
  await clickButton(user, /The Four Porches/);
  await clickButton(user, /^John0 of/);
  const seedBox = screen.getByLabelText("Seed for this book, or leave it blank");
  await user.clear(seedBox);
  await user.type(seedBox, seed);
  await clickButton(user, "Begin this path");
  expect(screen.getByRole("button", { name: /Sealed door/ })).toBeInTheDocument();
}

async function answerDoor(user: UserEvent) {
  await dismissNotices(user);
  const kind = document.querySelector("[data-puzzle]")?.getAttribute("data-puzzle");

  if (screen.queryByRole("button", { name: "Show the carving" })) {
    await clickButton(user, "Show the carving");
    expect(document.querySelector("blockquote")?.textContent?.length).toBeGreaterThan(8);
  }
  if (screen.queryByRole("button", { name: "Show first letters" })) {
    await clickButton(user, "Show first letters");
    expect(document.querySelector(".scaffold")).toBeTruthy();
  }
  if (screen.queryByRole("button", { name: "Uncover one word" })) {
    await clickButton(user, "Uncover one word");
    expect(document.querySelector(".scaffold")).toBeTruthy();
  }

  if (kind === "fill-gaps") {
    const gaps = screen.getAllByRole("textbox");
    for (const gap of gaps) await user.type(gap, "zzzz");
    await clickButton(user, "Set the words");
    expect(screen.getByText("Door shut")).toBeInTheDocument();
    const expected = [...document.querySelectorAll(".note-list li")].map((item) => {
      const match = item.textContent?.match(/carving says “([^”]+)”/);
      return match?.[1] ?? "";
    });
    expect(expected.length).toBe(gaps.length);
    for (let index = 0; index < gaps.length; index += 1) {
      await user.clear(gaps[index]!);
      await user.type(gaps[index]!, expected[index]!);
    }
    await clickButton(user, "Set the words");
  } else if (kind === "word-lock") {
    const tray = () => document.querySelector("[data-zone='tray']") as HTMLElement;
    await user.click(within(tray()).getAllByRole("button")[0]!);
    await clickButton(user, "Try this order");
    expect(heading("Not yet")).toBeInTheDocument();
    expect(screen.getByText("Door shut")).toBeInTheDocument();
    const verse = document.querySelector("blockquote")?.textContent ?? "";
    await clickButton(user, "Start over");
    for (const word of displayWords(verse)) {
      const chip = within(tray()).getAllByRole("button", { name: word })[0];
      if (!chip) throw new Error(`Missing word chip ${word}`);
      await user.click(chip);
    }
    await clickButton(user, "Try this order");
  } else if (kind === "reference-match") {
    await clickButton(user, "Match the names");
    expect(screen.getByText("Door shut")).toBeInTheDocument();
    const captions = [...document.querySelectorAll(".kjv-block figcaption")].map((item) => item.textContent ?? "");
    const selects = screen.getAllByRole("combobox");
    expect(captions.length).toBe(selects.length);
    for (let index = 0; index < selects.length; index += 1) {
      await user.selectOptions(selects[index]!, captions[index]!);
    }
    await clickButton(user, "Match the names");
  } else {
    const box = screen.getByRole("textbox");
    await user.type(box, "this is not the verse");
    const submit = screen.getByRole("button", { name: /Try the seal|Speak the seal|Check the meaning/ });
    await user.click(submit);
    expect(screen.getByText("Door shut")).toBeInTheDocument();
    const verse = document.querySelector("blockquote")?.textContent ?? "";
    expect(verse.length).toBeGreaterThan(8);
    await user.clear(box);
    await user.type(box, verse);
    await user.click(screen.getByRole("button", { name: /Try the seal|Speak the seal|Check the meaning/ }));
    if (kind === "boss") {
      const next = screen.queryByRole("button", { name: /Next seal|Open the sanctum/ });
      if (next) await user.click(next);
    }
  }

  await dismissNotices(user);
  const enter = screen.queryByRole("button", { name: /^Enter / });
  if (enter) await user.click(enter);
  const sanctum = screen.queryByRole("button", { name: "Open the sanctum" });
  if (sanctum) await user.click(sanctum);
  await dismissNotices(user);
}

describe("Scroll Seekers UI", () => {
  beforeEach(() => {
    localStorage.clear();
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute("open", "");
      };
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("returns from Options to the title screen", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await openOptions(user);
    await clickButton(user, "Back");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
    await openOptions(user);
    await user.keyboard("{Escape}");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });

  it("returns from Options to the run that opened it", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await startJohn(user);
    await openOptions(user);
    await clickButton(user, "Back");
    expect(screen.getByRole("button", { name: /Sealed door/ })).toBeInTheDocument();
    await openOptions(user);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: /Sealed door/ })).toBeInTheDocument();
  });

  it("returns from Options after the upgrade screen was opened from the title", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await openOptions(user);
    await clickButton(user, "Unlock the full expedition");
    expect(heading("The rest of the library")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("Verses on the road")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });

  it("returns from Options after the upgrade screen was opened during a run", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await startJohn(user);
    await openOptions(user);
    await clickButton(user, "Unlock the full expedition");
    await user.keyboard("{Escape}");
    expect(heading("Verses on the road")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: /Sealed door/ })).toBeInTheDocument();
  });

  it("opens Options from every road screen and comes back", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await clickButton(user, "Choose a road");
    await openOptions(user);
    await clickButton(user, "Back");
    expect(heading("Roads through the ruins")).toBeInTheDocument();

    await clickButton(user, /The Long Road/);
    await openOptions(user);
    await clickButton(user, "Back");
    expect(heading("The Long Road")).toBeInTheDocument();

    await clickButton(user, /The Four Porches/);
    await openOptions(user);
    await clickButton(user, "Back");
    expect(heading("The Four Porches")).toBeInTheDocument();

    await clickButton(user, /^John0 of/);
    await openOptions(user);
    await clickButton(user, "Back");
    expect(heading("John")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("The Four Porches")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("The Long Road")).toBeInTheDocument();
    await clickButton(user, "Back to the gate");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });

  it("selects and deselects verses, persists them, and can select them all again", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await openOptions(user);
    const verse = screen.getByRole("checkbox", { name: /John 3:16/ });
    expect(verse).toBeChecked();
    await user.click(verse);
    expect(verse).not.toBeChecked();
    await user.type(screen.getByLabelText("Search"), "John 14:6");
    expect(screen.queryByRole("checkbox", { name: /John 3:16/ })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /John 14:6/ })).toBeChecked();
    await user.clear(screen.getByLabelText("Search"));
    await clickButton(user, "Select all");
    expect(screen.getByRole("checkbox", { name: /John 3:16/ })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: /John 3:16/ }));
    await clickButton(user, "Back");

    cleanup();
    mount();
    await openOptions(user);
    expect(screen.getByRole("checkbox", { name: /John 3:16/ })).not.toBeChecked();
    await clickButton(user, "Reset to defaults");
    expect(screen.getByRole("checkbox", { name: /John 3:16/ })).toBeChecked();
  });

  it("keeps The Long Road, Shrines, Charter Stones, and Hidden Archive behind the free preview until purchase", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await clickButton(user, "Choose a road");
    await clickButton(user, /The Shrines/);
    expect(heading("The Shrines")).toBeInTheDocument();
    await clickButton(user, /The Open Gate/);
    expect(heading("The rest of the library")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("The Shrines")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("Roads through the ruins")).toBeInTheDocument();

    await clickButton(user, /The Charter Stones/);
    expect(heading("The Charter Stones")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /The creed/ })[0]!);
    expect(heading("The rest of the library")).toBeInTheDocument();
    await clickButton(user, "Restore purchases");
    expect(screen.getByRole("button", { name: "Preview the full expedition" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("The Charter Stones")).toBeInTheDocument();
    await clickButton(user, "Roads");

    await clickButton(user, /The Long Road/);
    await clickButton(user, /The Five Gates/);
    expect(heading("The rest of the library")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("The Long Road")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /The Hidden Archive/ })).not.toBeInTheDocument();
    await clickButton(user, "Back to the gate");

    await openOptions(user);
    await user.click(screen.getByRole("checkbox", { name: /Show Deuterocanonical books/ }));
    await clickButton(user, "Back");
    await clickButton(user, "Choose a road");
    await clickButton(user, /The Long Road/);
    await clickButton(user, /The Hidden Archive/);
    expect(heading("The rest of the library")).toBeInTheDocument();
    await clickButton(user, "Preview the full expedition");
    expect(screen.getByText("The full expedition is unlocked on this device.")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("The Long Road")).toBeInTheDocument();
    await clickButton(user, /The Hidden Archive/);
    expect(heading("The Hidden Archive")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tobit/ })).toBeEnabled();
    await user.keyboard("{Escape}");
    expect(heading("The Long Road")).toBeInTheDocument();

    await clickButton(user, "Roads");
    await clickButton(user, /The Shrines/);
    await clickButton(user, /The Open Gate/);
    expect(screen.getByRole("button", { name: /Enter The Open Gate/ })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: /Enter The Open Gate/ })).not.toBeInTheDocument();
    await clickButton(user, "Roads");
    await clickButton(user, /The Charter Stones/);
    await user.click(screen.getAllByRole("button", { name: /The creed/ })[0]!);
    expect(screen.getByRole("button", { name: "Begin this path" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Begin this path" })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("Roads through the ruins")).toBeInTheDocument();
  });

  it("keeps the full expedition and the deuterocanon choice after a reload", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await openOptions(user);
    await user.click(screen.getByRole("checkbox", { name: /Show Deuterocanonical books/ }));
    await clickButton(user, "Unlock the full expedition");
    await clickButton(user, "Preview the full expedition");
    await clickButton(user, "Back");
    await clickButton(user, "Back");
    cleanup();
    mount();
    await openOptions(user);
    expect(screen.getByRole("checkbox", { name: /Show Deuterocanonical books/ })).toBeChecked();
    expect(screen.queryByRole("button", { name: "Unlock the full expedition" })).not.toBeInTheDocument();
  });

  it("grades a wrong answer and then a right one, and walks back out of the run", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await startJohn(user, "short-john");
    await user.click(screen.getAllByRole("button", { name: /Sealed door/ })[0]!);
    expect(document.querySelector("[data-puzzle]")).toBeTruthy();
    await clickButton(user, "Back to the map");
    expect(screen.getByText("You are here")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Sealed door/ })[0]!);
    await user.keyboard("{Escape}");
    expect(screen.getByText("You are here")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Sealed door/ })[0]!);
    await answerDoor(user);
    if (!screen.queryByRole("heading", { name: "The roof is open" })) {
      expect(screen.getAllByRole("button", { name: /Sealed door|Face the sanctum door|Mend the cracked door/ }).length).toBeGreaterThan(0);
    }
    if (screen.queryByRole("button", { name: "Gatehouse" })) {
      await clickButton(user, "Gatehouse");
      expect(heading("Scroll Seekers")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
      await clickButton(user, "Continue");
      await clickButton(user, "Leave expedition");
      await clickButton(user, "Stay");
      expect(screen.getByRole("button", { name: "Leave expedition" })).toBeInTheDocument();
      await clickButton(user, "Leave expedition");
      await user.keyboard("{Escape}");
      expect(screen.getByRole("button", { name: "Leave expedition" })).toBeInTheDocument();
      await clickButton(user, "Leave expedition");
      await clickButton(user, "Confirm leaving the expedition");
      expect(heading("Scroll Seekers")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    }
  });

  it("finishes a one-verse expedition and leaves the complete screen", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await openOptions(user);
    await user.click(screen.getByRole("checkbox", { name: (name) => name.trim() === "John" }));
    await user.click(screen.getByRole("checkbox", { name: /John 3:16/ }));
    await clickButton(user, "Back");
    await startJohn(user, "one-verse");
    for (let door = 0; door < 6 && !screen.queryByRole("heading", { name: "The roof is open" }); door += 1) {
      const sealed = screen.queryByRole("button", { name: /Sealed door|Face the sanctum door|Mend the cracked door/ });
      if (!sealed) break;
      await user.click(sealed);
      await answerDoor(user);
    }
    expect(heading("The roof is open")).toBeInTheDocument();
    await clickButton(user, "Verse shelf");
    expect(heading("Verses in the lamp")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("The roof is open")).toBeInTheDocument();
    await clickButton(user, "Walk the map");
    expect(screen.getByRole("button", { name: "Gatehouse" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  }, 20000);

  it("types a practice answer, shows the King James line, and returns to the shelf", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await clickButton(user, "Verse shelf");
    expect(heading("Verses in the lamp")).toBeInTheDocument();
    const card = screen.getByRole("heading", { name: "John 3:16" }).closest("li");
    if (!card) throw new Error("John 3:16 is missing from the shelf");
    await user.click(within(card as HTMLElement).getByRole("button", { name: "Practice from memory" }));
    expect(heading("John 3:16")).toBeInTheDocument();
    await clickButton(user, "Show first letters");
    expect(document.querySelector(".scaffold")).toBeTruthy();
    const box = screen.getByRole("textbox");
    await user.type(box, "nope");
    await clickButton(user, "Check the meaning");
    expect(screen.getByText("Door shut")).toBeInTheDocument();
    const verse = document.querySelector("blockquote")?.textContent ?? "";
    expect(verse).toMatch(/For God so loved the world/);
    await user.clear(box);
    await user.type(box, verse);
    await clickButton(user, "Check the meaning");
    expect(screen.getByText("Door opens")).toBeInTheDocument();
    await clickButton(user, "Back to the shelf");
    expect(heading("Verses in the lamp")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });

  it("shows relics, treasures, and scrolls, and closes each way out", async () => {
    localStorage.setItem(
      "scrollseekers.awards.v1",
      JSON.stringify({
        relics: {
          "john-3-16": { clears: 3, occasions: ["a", "b", "c"], earned: true, dimmed: false, reviewFails: 0 },
        },
        trophies: ["book:john"],
        badges: ["first-line"],
        lastSuccessDay: "2026-12-07",
        streak: 2,
      }),
    );
    localStorage.setItem("scrollseekers.treasures.v1", JSON.stringify({ counts: { shekel: 2 } }));
    localStorage.setItem("scrollseekers.scrolls.v1", JSON.stringify({ found: ["herodian-lamps"] }));
    const user = userEvent.setup({ delay: null });
    mount();
    await clickButton(user, "Relic hall");
    expect(heading("Lamps and seals")).toBeInTheDocument();
    expect(screen.getByText("Lamp of John 3:16")).toBeInTheDocument();
    expect(screen.getByText("First lamp")).toBeInTheDocument();
    await clickButton(user, "Back");
    expect(heading("Scroll Seekers")).toBeInTheDocument();

    await clickButton(user, "Profile");
    expect(heading("What you carry")).toBeInTheDocument();
    expect(screen.getByText("Shekel of silver")).toBeInTheDocument();
    await clickButton(user, "Herodian lamps");
    expect(heading("Herodian lamps")).toBeInTheDocument();
    await clickButton(user, "Close the scroll");
    expect(screen.queryByRole("heading", { name: "Herodian lamps" })).not.toBeInTheDocument();
    await clickButton(user, "Herodian lamps");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("heading", { name: "Herodian lamps" })).not.toBeInTheDocument();
    expect(heading("What you carry")).toBeInTheDocument();
    await clickButton(user, "Relic hall");
    expect(heading("Lamps and seals")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("What you carry")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });

  it("closes the rules dialog", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await clickButton(user, "Read the full rule");
    expect(screen.getByRole("heading", { name: "How the seals listen" })).toBeInTheDocument();
    await clickButton(user, "Back to the gate");
    expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false);
    expect(heading("Scroll Seekers")).toBeInTheDocument();
  });
});
