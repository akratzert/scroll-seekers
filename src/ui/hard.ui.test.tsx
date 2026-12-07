// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App.tsx";
import { Recall } from "./puzzles/Recall.tsx";
import type { Verse } from "../scoring/types.ts";

function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

const greek: Verse = {
  id: "john-1-1",
  reference: "Ἰωάννης 1:1",
  text: "Εν αρχη ην ο λογος",
  clues: [],
  ideas: [],
  bookId: "john",
  book: "Ἰωάννης",
  section: "gospels",
  topics: [],
  script: "greek",
  hintText: "In the beginning was the Word",
  awardId: "john-1-1#original",
};

describe("Hard Mode controls", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("saves the Hard Mode choice from Options", async () => {
    const user = userEvent.setup({ delay: null });
    mount();
    await user.click(screen.getByRole("button", { name: "Options" }));
    const select = screen.getByLabelText(/Hard Mode/);
    expect(select).toHaveValue("off");
    await user.selectOptions(select, "original");
    expect(localStorage.getItem("scrollseekers.settings.v1")).toContain("original");
    await user.selectOptions(select, "latin");
    expect(screen.getByRole("option", { name: "Latin Vulgate" })).toBeInTheDocument();
  });

  it("types Greek from the on-screen keyboard and can show the translation", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Recall verse={greek} initialPeeked={false} offerScaffold={false} help="Word for word." submitLabel="Try" onGraded={() => undefined} />);
    expect(screen.getByText("Hard Mode")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "α" }));
    expect(screen.getByRole("textbox")).toHaveValue("α");
    await user.click(screen.getByRole("button", { name: "Show the translation" }));
    expect(screen.getByText("In the beginning was the Word")).toBeInTheDocument();
    cleanup();
    const hebrew: Verse = { ...greek, script: "hebrew", text: "בראשית", reference: "בראשית 1:1" };
    render(<Recall verse={hebrew} initialPeeked={false} offerScaffold={false} help="Word for word." submitLabel="Try" onGraded={() => undefined} />);
    expect(screen.getByRole("textbox")).toHaveAttribute("dir", "rtl");
    expect(document.querySelector(".script-keys")).toHaveAttribute("dir", "rtl");
    await user.click(screen.getByRole("button", { name: "א" }));
    expect(screen.getByRole("textbox")).toHaveValue("א");
  });
});
