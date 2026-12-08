// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App.tsx";

const samples = [
  { tag: "es-ES", open: "Leer la regla completa", title: "Cómo escuchan los sellos", back: "Volver a la puerta" },
  { tag: "fr-FR", open: "Lire la règle entière", title: "Comment les sceaux écoutent", back: "Retour à la porte" },
  { tag: "he-IL", open: "לקרוא את הכלל כולו", title: "איך החותמות שומעות", back: "חזרה אל הדלת" },
  { tag: "ja-JP", open: "規則をすべて読む", title: "印が聞くとき", back: "扉へ戻る" },
];

function setNavigator(language: string) {
  Object.defineProperty(window.navigator, "language", { configurable: true, get: () => language });
  Object.defineProperty(window.navigator, "languages", { configurable: true, get: () => [language] });
}

describe("rules in each language", () => {
  beforeEach(() => {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute("open", "");
      };
    }
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    setNavigator("en-US");
  });

  it.each(samples)("opens translated rules for $tag", async ({ tag, open, title, back }) => {
    const user = userEvent.setup({ delay: null });
    localStorage.clear();
    setNavigator(tag);
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    expect(screen.queryByRole("button", { name: "Read the full rule" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: open }));
    const dialog = document.querySelector("dialog");
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "How the seals listen" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: back })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back to the gate" })).not.toBeInTheDocument();
  });
});
