// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import App from "../App.tsx";
import { LOCALE_KEY } from "../i18n/detect.ts";

const englishTagline = "The Word of God shall be your light to guide you to priceless treasures of wisdom and knowledge of the truth.";
const spanishTagline = "La Palabra de Dios será tu luz para guiarte a tesoros inestimables de sabiduría y conocimiento de la verdad.";

function setNavigator(language: string) {
  Object.defineProperty(window.navigator, "language", { configurable: true, get: () => language });
  Object.defineProperty(window.navigator, "languages", { configurable: true, get: () => [language] });
}

function mount() {
  return render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

describe("language choice", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    setNavigator("en-US");
  });

  it("follows es-MX on a fresh load", () => {
    localStorage.clear();
    setNavigator("es-MX");
    mount();
    expect(screen.getByText(spanishTagline)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("es");
    expect(screen.getByRole("button", { name: "Elige un camino" })).toBeInTheDocument();
  });

  it("stays in English when the device language is not supported", () => {
    localStorage.clear();
    setNavigator("fr-FR");
    mount();
    expect(screen.getByText(englishTagline)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose a road" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("lets a saved choice override detection, and shows Reina-Valera 1909", async () => {
    const user = userEvent.setup({ delay: null });
    localStorage.clear();
    setNavigator("es-MX");
    mount();
    await user.click(screen.getByRole("button", { name: "Opciones" }));
    await user.selectOptions(screen.getByLabelText("Idioma"), "en");
    expect(localStorage.getItem(LOCALE_KEY)).toBe("en");
    expect(screen.getByRole("heading", { name: "Verses on the road" })).toBeInTheDocument();
    cleanup();
    setNavigator("es-MX");
    mount();
    expect(screen.getByRole("button", { name: "Choose a road" })).toBeInTheDocument();
    expect(screen.queryByText(spanishTagline)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Options" }));
    await user.selectOptions(screen.getByLabelText("Language"), "es");
    cleanup();
    setNavigator("fr-FR");
    mount();
    expect(screen.getByText(spanishTagline)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Opciones" }));
    expect(screen.getByText(/Porque de tal manera amó Dios al mundo/)).toBeInTheDocument();
  });
});
